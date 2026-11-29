import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { connectTestServer, testKey } from "./testing/connectTestServer.ts";

const api = "https://api.x.ai";
const id = "364e9d16-a5dd-4aaa-8c6b-3d47cc0c6a8e";
const output =
  "https://vidgen.x.ai/xai-vidgen-bucket/clouds.mp4?signature=fixture";
const mp4Header = Buffer.from("000000106674797069736f6d00000000", "hex");
const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXuUAAAAASUVORK5CYII=";

describe("Grok Imagine video tasks", () => {
  it.each([
    {
      model: "grok-imagine-video-1.5",
      image: true,
      expectedResolution: "720p",
      expectedInputs: {
        image: { url: `data:image/png;base64,${png}` },
        last_frame: { url: `data:image/png;base64,${png}` },
        reference_images: [{ url: `data:image/png;base64,${png}` }],
      },
    },
    {
      model: "grok-imagine-video-1.5-lite",
      image: false,
      expectedResolution: "1080p",
      expectedInputs: {},
    },
  ])(
    "generates video with $model and records the actual charge",
    async (test) => {
      let polls = 0;
      const server = await connectTestServer({
        key: testKey,
        respond: (request) => {
          if (request.url === output)
            return Promise.resolve(new Response(mp4Header));
          if (request.url === `${api}/v1/videos/generations`)
            return Promise.resolve(Response.json({ request_id: id }));
          expect(request.url).toBe(`${api}/v1/videos/${id}`);
          polls += 1;
          return Promise.resolve(
            polls === 1
              ? Response.json({ status: "pending" })
              : Response.json({
                  status: "done",
                  video: { url: output, duration: 4, respect_moderation: true },
                  usage: { cost_in_usd_ticks: "5900000000" },
                }),
          );
        },
      });
      const picture = join(server.folder, "picture.png");
      if (test.image) await writeFile(picture, Buffer.from(png, "base64"));
      const result = await server.generate({
        model: test.model,
        resolution: test.expectedResolution,
        duration_seconds: 4,
        width_pixels: 900,
        height_pixels: 600,
        with_audio: false,
        ...(test.image
          ? {
              first_frame_path: picture,
              last_frame_path: picture,
              reference_image_paths: [picture],
            }
          : {}),
      });

      const [created] = server.requests;
      expect(server.requests.map((request) => request.method)).toEqual([
        "POST",
        "GET",
        "GET",
        "GET",
      ]);
      expect(server.waits).toEqual([5, 5]);
      expect(await created?.json()).toEqual({
        model: test.model,
        prompt: "White clouds drift past a hill.",
        duration: 4,
        resolution: test.expectedResolution,
        generate_audio: false,
        aspect_ratio: "3:2",
        ...test.expectedInputs,
      });
      expect(
        server.requests.map((request) => request.headers.get("authorization")),
      ).toEqual([
        `Bearer ${testKey}`,
        `Bearer ${testKey}`,
        `Bearer ${testKey}`,
        null,
      ]);
      expect(server.requests.at(-1)?.redirect).toBe("error");
      const path = join(server.folder, "clouds.mp4");
      expect(result.structuredContent).toEqual({
        files: [{ path, kind: "video" }],
        cost_usd: 0.59,
        cost_is_estimate: false,
      });
      expect(await readFile(path)).toEqual(mp4Header);
    },
  );

  it.each([
    {
      model: "grok-imagine-video-1.5-lite",
      resolution: "720p",
      message: "Choose Grok Imagine Video 1.5",
    },
    {
      model: "grok-imagine-video-1.5",
      resolution: "1080p",
      message: "Choose 480p or 720p",
    },
  ])(
    "rejects unsupported inputs for $model at $resolution before submitting",
    async (test) => {
      const server = await connectTestServer({
        key: testKey,
        respond: () => Promise.reject(new Error("Unexpected request")),
      });
      const result = await server.generate({
        model: test.model,
        resolution: test.resolution,
        last_frame_path: "end.png",
      });
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result.content)).toContain(test.message);
      expect(server.requests).toHaveLength(0);
    },
  );

  it("does not request a video URL outside xAI storage", async () => {
    const server = await connectTestServer({
      key: testKey,
      respond: (request) =>
        Promise.resolve(
          request.method === "POST"
            ? Response.json({ request_id: id })
            : Response.json({
                status: "done",
                video: { url: "https://untrusted.example/clouds.mp4" },
              }),
        ),
    });
    const result = await server.generate();
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain(id);
    expect(server.requests.map((request) => request.url)).toEqual([
      `${api}/v1/videos/generations`,
      `${api}/v1/videos/${id}`,
    ]);
  });
});
