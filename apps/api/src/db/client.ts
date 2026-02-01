import { PgClient } from "@effect/sql-pg"
import { Config, Redacted } from "effect"

export const PgClientLive = PgClient.layerConfig({
  url: Config.redacted("DATABASE_URL").pipe(
    Config.withDefault(Redacted.make("postgres://postgres:postgres@localhost:5432/slopchat"))
  )
})

export { PgClient }
