import type { CreatePostRequest, SearchParams, UpdatePostRequest } from "@slopchat/shared"
import { PaginatedPosts, Post, PostId, PostNotFound, TagsResponse } from "@slopchat/shared"
import { randomUUID } from "crypto"
import type { Context } from "effect"
import { Effect, Layer, Ref } from "effect"

import { PostsService } from "./PostsService.js"

const makePostsServiceMemory = Effect.gen(function*() {
  const postsRef = yield* Ref.make<Map<string, Post>>(new Map())

  const list = (page: number, limit: number, tag?: string): Effect.Effect<PaginatedPosts> =>
    Effect.gen(function*() {
      const posts = yield* Ref.get(postsRef)
      let allPosts = Array.from(posts.values())

      if (tag) {
        allPosts = allPosts.filter(p => p.tags.includes(tag))
      }

      allPosts.sort((a, b) => b.createdAt - a.createdAt)

      const total = allPosts.length
      const totalPages = Math.ceil(total / limit)
      const start = (page - 1) * limit
      const paginatedPosts = allPosts.slice(start, start + limit)

      return new PaginatedPosts({
        posts: paginatedPosts,
        total,
        page,
        limit,
        totalPages
      })
    })

  const getById = (id: PostId): Effect.Effect<Post, PostNotFound> =>
    Effect.gen(function*() {
      const posts = yield* Ref.get(postsRef)
      const post = posts.get(id)
      if (!post) {
        return yield* Effect.fail(new PostNotFound({ id }))
      }
      return post
    })

  const search = (params: SearchParams): Effect.Effect<PaginatedPosts> =>
    Effect.gen(function*() {
      const posts = yield* Ref.get(postsRef)
      const query = params.q.toLowerCase()
      const page = params.page ?? 1
      const limit = params.limit ?? 20

      const matchingPosts = Array.from(posts.values()).filter(p =>
        p.title.toLowerCase().includes(query)
        || p.content.toLowerCase().includes(query)
        || p.tags.some(t => t.toLowerCase().includes(query))
      )

      matchingPosts.sort((a, b) => b.createdAt - a.createdAt)

      const total = matchingPosts.length
      const totalPages = Math.ceil(total / limit)
      const start = (page - 1) * limit
      const paginatedPosts = matchingPosts.slice(start, start + limit)

      return new PaginatedPosts({
        posts: paginatedPosts,
        total,
        page,
        limit,
        totalPages
      })
    })

  const create = (request: CreatePostRequest): Effect.Effect<Post> =>
    Effect.gen(function*() {
      const now = Date.now()
      const id = PostId.make(randomUUID())
      const post = new Post({
        id,
        title: request.title,
        content: request.content,
        tags: request.tags,
        createdAt: now,
        updatedAt: now
      })
      yield* Ref.update(postsRef, posts => {
        const newMap = new Map(posts)
        newMap.set(id, post)
        return newMap
      })
      return post
    })

  const update = (id: PostId, request: UpdatePostRequest): Effect.Effect<Post, PostNotFound> =>
    Effect.gen(function*() {
      const posts = yield* Ref.get(postsRef)
      const existing = posts.get(id)
      if (!existing) {
        return yield* Effect.fail(new PostNotFound({ id }))
      }

      const updated = new Post({
        id: existing.id,
        title: request.title ?? existing.title,
        content: request.content ?? existing.content,
        tags: request.tags ?? existing.tags,
        createdAt: existing.createdAt,
        updatedAt: Date.now()
      })

      yield* Ref.update(postsRef, posts => {
        const newMap = new Map(posts)
        newMap.set(id, updated)
        return newMap
      })
      return updated
    })

  const deletePost = (id: PostId): Effect.Effect<void, PostNotFound> =>
    Effect.gen(function*() {
      const posts = yield* Ref.get(postsRef)
      if (!posts.has(id)) {
        return yield* Effect.fail(new PostNotFound({ id }))
      }
      yield* Ref.update(postsRef, posts => {
        const newMap = new Map(posts)
        newMap.delete(id)
        return newMap
      })
    })

  const getTags = (): Effect.Effect<TagsResponse> =>
    Effect.gen(function*() {
      const posts = yield* Ref.get(postsRef)
      const tagSet = new Set<string>()
      for (const post of posts.values()) {
        for (const tag of post.tags) {
          tagSet.add(tag)
        }
      }
      return new TagsResponse({ tags: Array.from(tagSet).sort() })
    })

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

export const PostsServiceMemory = Layer.effect(PostsService, makePostsServiceMemory)
