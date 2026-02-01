import { Schema } from "effect"

export class PostNotFound extends Schema.TaggedError<PostNotFound>()(
  "PostNotFound",
  { id: Schema.String }
) {}

export class ValidationError extends Schema.TaggedError<ValidationError>()(
  "ValidationError",
  { message: Schema.String }
) {}
