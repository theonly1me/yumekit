import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { connectTestServer } from "./testing/connectTestServer.ts";
import { uploads, videoResponses } from "./testing/videoResponses.ts";

const gateway =
  "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXuUAAAAASUVORK5CYII=",
  "base64",
);

describe("Wan through BeatAPI", () => {
  it.each([
    { model: "wan-3.0", duration: 2 },
    { model: "wan-3.0-prime", duration: 4 },
  ])(
    "sends portrait first and last frames for $model through the configured gateway",
    async (test) => {
      const server = await connectTestServer({
        environment: {
          YUMEKIT_MEDIA_GATEWAY_ENDPOINT: gateway,
          YUMEKIT_MEDIA_GATEWAY_TOKEN: "gateway-placeholder",
        },
        respond: videoResponses(),
      });
      const first = join(server.folder, "open.png");
      const last = join(server.folder, "close.png");
      await Promise.all([writeFile(first, png), writeFile(last, png)]);
      const result = await server.generate({
        model: test.model,
        duration_seconds: test.duration,
        width_pixels: 720,
        height_pixels: 1280,
        first_frame_path: first,
        last_frame_path: last,
      });

      expect(result.isError).toBeUndefined();
      const create = server.requests.find((request) =>
        request.url.endsWith("/v1/videos/tasks"),
      );
      expect(create?.url).toBe(`${gateway}/custom-beat-api/v1/videos/tasks`);
      expect(create?.headers.get("cf-aig-authorization")).toBe(
        "Bearer gateway-placeholder",
      );
      expect(await create?.json()).toEqual({
        model: test.model,
        prompt: "White clouds drift past a hill.",
        duration: test.duration,
        aspect_ratio: "9:16",
        resolution: "720p",
        images: uploads,
      });
    },
  );
});
