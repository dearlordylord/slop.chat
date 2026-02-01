import { SqlClient } from "@effect/sql"
import type { CreatePostRequest, SearchParams, UpdatePostRequest } from "@slopchat/shared"
import { PaginatedPosts, Post, PostId, PostNotFound, TagsResponse } from "@slopchat/shared"
import type { Context } from "effect"
import { Effect, Layer } from "effect"
import { v4 as uuid } from "uuid"

import { PgClientLive } from "../db/client.js"
import { PostsService } from "./PostsService.js"

interface PostRow {
  id: string
  title: string
  content: string
  tags: Array<string>
  created_at: Date
  updated_at: Date
}

const makePostsServiceLive = Effect.gen(function*() {
  const sql = yield* SqlClient.SqlClient

  const rowToPost = (row: PostRow): Post =>
    new Post({
      id: PostId.make(row.id),
      title: row.title,
      content: row.content,
      tags: row.tags ?? [],
      createdAt: row.created_at.getTime(),
      updatedAt: row.updated_at.getTime()
    })

  const list = (page: number, limit: number, tag?: string): Effect.Effect<PaginatedPosts> =>
    Effect.gen(function*() {
      const offset = (page - 1) * limit

      const countResult = tag
        ? yield* sql<{ count: string }>`SELECT COUNT(*)::text as count FROM posts WHERE ${tag} = ANY(tags)`
        : yield* sql<{ count: string }>`SELECT COUNT(*)::text as count FROM posts`

      const total = parseInt(countResult[0]?.count ?? "0", 10)

      const rows = tag
        ? yield* sql<PostRow>`
            SELECT id, title, content, tags, created_at, updated_at
            FROM posts
            WHERE ${tag} = ANY(tags)
            ORDER BY created_at DESC
            LIMIT ${limit} OFFSET ${offset}
          `
        : yield* sql<PostRow>`
            SELECT id, title, content, tags, created_at, updated_at
            FROM posts
            ORDER BY created_at DESC
            LIMIT ${limit} OFFSET ${offset}
          `

      return new PaginatedPosts({
        posts: rows.map(rowToPost),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      })
    }).pipe(Effect.orDie)

  const getByIdInternal = (id: PostId) =>
    Effect.gen(function*() {
      const rows = yield* sql<PostRow>`
        SELECT id, title, content, tags, created_at, updated_at
        FROM posts
        WHERE id = ${id}
      `
      if (rows.length === 0) {
        return yield* Effect.fail(new PostNotFound({ id }))
      }
      return rowToPost(rows[0]!)
    })

  const getById = (id: PostId): Effect.Effect<Post, PostNotFound> =>
    getByIdInternal(id).pipe(Effect.catchTag("SqlError", (e) => Effect.die(e)))

  const search = (params: SearchParams): Effect.Effect<PaginatedPosts> =>
    Effect.gen(function*() {
      const query = params.q
      const page = params.page ?? 1
      const limit = params.limit ?? 20
      const offset = (page - 1) * limit

      // Use PostgreSQL full-text search
      const countResult = yield* sql<{ count: string }>`
        SELECT COUNT(*)::text as count FROM posts
        WHERE to_tsvector('english', title || ' ' || content || ' ' || array_to_string(tags, ' '))
              @@ plainto_tsquery('english', ${query})
      `

      const total = parseInt(countResult[0]?.count ?? "0", 10)

      const rows = yield* sql<PostRow>`
        SELECT id, title, content, tags, created_at, updated_at
        FROM posts
        WHERE to_tsvector('english', title || ' ' || content || ' ' || array_to_string(tags, ' '))
              @@ plainto_tsquery('english', ${query})
        ORDER BY ts_rank(
          to_tsvector('english', title || ' ' || content || ' ' || array_to_string(tags, ' ')),
          plainto_tsquery('english', ${query})
        ) DESC, created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `

      return new PaginatedPosts({
        posts: rows.map(rowToPost),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      })
    }).pipe(Effect.orDie)

  const create = (request: CreatePostRequest): Effect.Effect<Post> =>
    Effect.gen(function*() {
      const id = uuid()
      const now = new Date()

      yield* sql`
        INSERT INTO posts (id, title, content, tags, created_at, updated_at)
        VALUES (${id}, ${request.title}, ${request.content}, ${request.tags}, ${now}, ${now})
      `

      return new Post({
        id: PostId.make(id),
        title: request.title,
        content: request.content,
        tags: request.tags,
        createdAt: now.getTime(),
        updatedAt: now.getTime()
      })
    }).pipe(Effect.orDie)

  const update = (id: PostId, request: UpdatePostRequest): Effect.Effect<Post, PostNotFound> =>
    Effect.gen(function*() {
      // First check if exists
      const existing = yield* getByIdInternal(id)

      const now = new Date()
      const newTitle = request.title ?? existing.title
      const newContent = request.content ?? existing.content
      const newTags = request.tags ?? existing.tags

      yield* sql`
        UPDATE posts
        SET title = ${newTitle},
            content = ${newContent},
            tags = ${newTags},
            updated_at = ${now}
        WHERE id = ${id}
      `

      return new Post({
        id: existing.id,
        title: newTitle,
        content: newContent,
        tags: newTags,
        createdAt: existing.createdAt,
        updatedAt: now.getTime()
      })
    }).pipe(Effect.catchTag("SqlError", (e) => Effect.die(e)))

  const deletePost = (id: PostId): Effect.Effect<void, PostNotFound> =>
    Effect.gen(function*() {
      // First check if exists
      yield* getByIdInternal(id)

      yield* sql`DELETE FROM posts WHERE id = ${id}`
    }).pipe(Effect.catchTag("SqlError", (e) => Effect.die(e)))

  const getTags = (): Effect.Effect<TagsResponse> =>
    Effect.gen(function*() {
      const rows = yield* sql<{ tag: string }>`
        SELECT DISTINCT unnest(tags) as tag FROM posts ORDER BY tag
      `
      return new TagsResponse({ tags: rows.map(r => r.tag) })
    }).pipe(Effect.orDie)

  return {
    list,
    getById,
    search,
    create,
    update,
    delete: deletePost,
    getTags
  } satisfies Context.Tag.Service<PostsService>
})

export const PostsServiceLive = Layer.effect(PostsService, makePostsServiceLive).pipe(
  Layer.provide(PgClientLive)
)
