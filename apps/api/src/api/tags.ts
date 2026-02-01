import { HttpApiEndpoint, HttpApiGroup } from "@effect/platform"
import { TagsResponse } from "@slopchat/shared"

export class TagsApi extends HttpApiGroup.make("tags")
  .add(
    HttpApiEndpoint.get("list", "/api/tags")
      .addSuccess(TagsResponse)
  )
{}
