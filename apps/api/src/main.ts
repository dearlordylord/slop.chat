import { createServer } from "node:http"

import { HttpApi, HttpApiBuilder, HttpApiEndpoint, HttpApiGroup, HttpMiddleware, HttpServer } from "@effect/platform"
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node"
import { EchoRequest, EchoResponse, HealthResponse, PostId } from "@slopchat/shared"
import { Effect, Layer, Schema } from "effect"

import { PostsApi } from "./api/posts.js"
import { TagsApi } from "./api/tags.js"
import { runSeed } from "./seed.js"
import { PostsService } from "./services/PostsService.js"
import { PostsServiceLive } from "./services/PostsServiceLive.js"
import { PostsServiceMemory } from "./services/PostsServiceMemory.js"

// API Definition

class HealthApi extends HttpApiGroup.make("health")
  .add(
    HttpApiEndpoint.get("check", "/health")
      .addSuccess(HealthResponse)
  )
{}

class EchoApi extends HttpApiGroup.make("echo")
  .add(
    HttpApiEndpoint.get("echoGet", "/api/echo")
      .setUrlParams(Schema.Struct({
        message: Schema.String
      }))
      .addSuccess(EchoResponse)
  )
  .add(
    HttpApiEndpoint.post("echoPost", "/api/echo")
      .setPayload(EchoRequest)
      .addSuccess(EchoResponse)
  )
{}

class MyApi extends HttpApi.make("slopchat")
  .add(HealthApi)
  .add(EchoApi)
  .add(PostsApi)
  .add(TagsApi)
{}

// Implementation

const HealthLive = HttpApiBuilder.group(
  MyApi,
  "health",
  (handlers) =>
    handlers.handle("check", () =>
      Effect.succeed(
        new HealthResponse({
          status: "ok",
          timestamp: Date.now()
        })
      ))
)

const EchoLive = HttpApiBuilder.group(
  MyApi,
  "echo",
  (handlers) =>
    handlers
      .handle("echoGet", ({ urlParams }) =>
        Effect.succeed(
          new EchoResponse({ echo: urlParams.message })
        ))
      .handle("echoPost", ({ payload }) =>
        Effect.succeed(
          new EchoResponse({ echo: payload.message })
        ))
)

const PostsLive = HttpApiBuilder.group(
  MyApi,
  "posts",
  (handlers) =>
    handlers
      .handle("list", ({ urlParams }) =>
        Effect.gen(function*() {
          const service = yield* PostsService
          return yield* service.list(
            urlParams.page ?? 1,
            urlParams.limit ?? 20,
            urlParams.tag
          )
        }))
      .handle("getById", ({ path }) =>
        Effect.gen(function*() {
          const service = yield* PostsService
          return yield* service.getById(PostId.make(path.id))
        }))
      .handle("search", ({ urlParams }) =>
        Effect.gen(function*() {
          const service = yield* PostsService
          return yield* service.search({
            q: urlParams.q,
            page: urlParams.page,
            limit: urlParams.limit
          })
        }))
      .handle("create", ({ payload }) =>
        Effect.gen(function*() {
          const service = yield* PostsService
          return yield* service.create(payload)
        }))
      .handle("update", ({ path, payload }) =>
        Effect.gen(function*() {
          const service = yield* PostsService
          return yield* service.update(PostId.make(path.id), payload)
        }))
      .handle("delete", ({ path }) =>
        Effect.gen(function*() {
          const service = yield* PostsService
          yield* service.delete(PostId.make(path.id))
        }))
)

const TagsLive = HttpApiBuilder.group(
  MyApi,
  "tags",
  (handlers) =>
    handlers.handle("list", () =>
      Effect.gen(function*() {
        const service = yield* PostsService
        return yield* service.getTags()
      }))
)

// Service layer selection: USE_POSTGRES=true for PostgreSQL, otherwise in-memory
const usePostgres = process.env.USE_POSTGRES === "true"
const PostsServiceLayer = usePostgres ? PostsServiceLive : PostsServiceMemory

const ApiLive = HttpApiBuilder.api(MyApi).pipe(
  Layer.provide([HealthLive, EchoLive, PostsLive, TagsLive]),
  Layer.provide(PostsServiceLayer)
)

// Server

const ServerLive = HttpApiBuilder.serve(HttpMiddleware.logger).pipe(
  Layer.provide(HttpApiBuilder.middlewareCors()),
  Layer.provide(ApiLive),
  HttpServer.withLogAddress,
  Layer.provide(NodeHttpServer.layer(createServer, { port: 3001 }))
)

// Run seed if using Postgres, then start server
const program = usePostgres
  ? Effect.gen(function*() {
    yield* runSeed
    yield* Layer.launch(ServerLive)
  })
  : Layer.launch(ServerLive)

program.pipe(Effect.orDie, NodeRuntime.runMain)
