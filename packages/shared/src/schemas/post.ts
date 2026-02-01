import { Schema } from "effect"

// Branded PostId type
export const PostId = Schema.String.pipe(Schema.brand("PostId"))
export type PostId = typeof PostId.Type

// Post schema
export class Post extends Schema.Class<Post>("Post")({
  id: PostId,
  title: Schema.String,
  content: Schema.String,
  tags: Schema.Array(Schema.String),
  createdAt: Schema.Number,
  updatedAt: Schema.Number
}) {}

// Request schemas
export class CreatePostRequest extends Schema.Class<CreatePostRequest>("CreatePostRequest")({
  title: Schema.String,
  content: Schema.String,
  tags: Schema.Array(Schema.String)
}) {}

export class UpdatePostRequest extends Schema.Class<UpdatePostRequest>("UpdatePostRequest")({
  title: Schema.optional(Schema.String),
  content: Schema.optional(Schema.String),
  tags: Schema.optional(Schema.Array(Schema.String))
}) {}

// Pagination schemas
export class PaginationParams extends Schema.Class<PaginationParams>("PaginationParams")({
  page: Schema.optional(Schema.NumberFromString).pipe(Schema.withConstructorDefault(() => 1)),
  limit: Schema.optional(Schema.NumberFromString).pipe(Schema.withConstructorDefault(() => 20))
}) {}

export class PaginatedPosts extends Schema.Class<PaginatedPosts>("PaginatedPosts")({
  posts: Schema.Array(Post),
  total: Schema.Number,
  page: Schema.Number,
  limit: Schema.Number,
  totalPages: Schema.Number
}) {}

// Search params
export class SearchParams extends Schema.Class<SearchParams>("SearchParams")({
  q: Schema.String,
  page: Schema.optional(Schema.NumberFromString).pipe(Schema.withConstructorDefault(() => 1)),
  limit: Schema.optional(Schema.NumberFromString).pipe(Schema.withConstructorDefault(() => 20))
}) {}

// Tag list response
export class TagsResponse extends Schema.Class<TagsResponse>("TagsResponse")({
  tags: Schema.Array(Schema.String)
}) {}
