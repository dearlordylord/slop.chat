import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "@effect/platform"
import { CreatePostRequest, PaginatedPosts, Post, PostNotFound, UpdatePostRequest } from "@slopchat/shared"
import { Schema } from "effect"

// URL params schemas
const PostIdParam = HttpApiSchema.param("id", Schema.String)

const ListParams = Schema.Struct({
  page: Schema.optional(Schema.NumberFromString),
  limit: Schema.optional(Schema.NumberFromString),
  tag: Schema.optional(Schema.String)
})

const SearchParams = Schema.Struct({
  q: Schema.String,
  page: Schema.optional(Schema.NumberFromString),
  limit: Schema.optional(Schema.NumberFromString)
})

// PostsApi group
export class PostsApi extends HttpApiGroup.make("posts")
  .add(
    HttpApiEndpoint.get("list", "/api/posts")
      .setUrlParams(ListParams)
      .addSuccess(PaginatedPosts)
  )
  .add(
    HttpApiEndpoint.get("getById")`/api/posts/${PostIdParam}`
      .addSuccess(Post)
      .addError(PostNotFound, { status: 404 })
  )
  .add(
    HttpApiEndpoint.get("search", "/api/posts/search")
      .setUrlParams(SearchParams)
      .addSuccess(PaginatedPosts)
  )
  .add(
    HttpApiEndpoint.post("create", "/api/posts")
      .setPayload(CreatePostRequest)
      .addSuccess(Post, { status: 201 })
  )
  .add(
    HttpApiEndpoint.put("update")`/api/posts/${PostIdParam}`
      .setPayload(UpdatePostRequest)
      .addSuccess(Post)
      .addError(PostNotFound, { status: 404 })
  )
  .add(
    HttpApiEndpoint.del("delete")`/api/posts/${PostIdParam}`
      .addSuccess(Schema.Void)
      .addError(PostNotFound, { status: 404 })
  )
{}
