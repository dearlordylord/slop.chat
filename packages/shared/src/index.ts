import { Schema } from "effect"

// Health endpoint schemas
export class HealthResponse extends Schema.Class<HealthResponse>("HealthResponse")({
  status: Schema.Literal("ok"),
  timestamp: Schema.Number
}) {}

// Echo endpoint schemas
export class EchoRequest extends Schema.Class<EchoRequest>("EchoRequest")({
  message: Schema.String
}) {}

export class EchoResponse extends Schema.Class<EchoResponse>("EchoResponse")({
  echo: Schema.String
}) {}

// Post schemas
export * from "./schemas/errors.js"
export * from "./schemas/post.js"
