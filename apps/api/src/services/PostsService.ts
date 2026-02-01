import type {
  CreatePostRequest,
  PaginatedPosts,
  Post,
  PostId,
  SearchParams,
  TagsResponse,
  UpdatePostRequest
} from "@slopchat/shared"
import type { PostNotFound } from "@slopchat/shared"
import type { Effect } from "effect"
import { Context } from "effect"

export interface PostsServiceI {
  readonly list: (page: number, limit: number, tag?: string) => Effect.Effect<PaginatedPosts>
  readonly getById: (id: PostId) => Effect.Effect<Post, PostNotFound>
  readonly search: (params: SearchParams) => Effect.Effect<PaginatedPosts>
  readonly create: (request: CreatePostRequest) => Effect.Effect<Post>
  readonly update: (id: PostId, request: UpdatePostRequest) => Effect.Effect<Post, PostNotFound>
  readonly delete: (id: PostId) => Effect.Effect<void, PostNotFound>
  readonly getTags: () => Effect.Effect<TagsResponse>
}

export class PostsService extends Context.Tag("PostsService")<PostsService, PostsServiceI>() {}
