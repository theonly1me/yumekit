import { describe, expect, it } from "vitest";
import { connectTestServer, testKey } from "./testing/connectTestServer.ts";
import { videoResponses } from "./testing/videoResponses.ts";

describe("BeatAPI model settings", () => {
  it.each([
    {
      input: { model: "wan-3.0-prime", duration_seconds: 2 },
      message: "4 to 30 seconds for Wan 3.0 Prime",
    },
    {
      input: { model: "wan-3.0", with_audio: false },
      message: "Wan 3.0 has no sound switch",
    },
    {
      input: {
        model: "kling-v4-flash",
        first_frame_path: "first.png",
        last_frame_path: "last.png",
      },
      message: "accepts a first frame only",
    },
    {
      input: { model: "minimax-h3", resolution: "2K", duration_seconds: 16 },
      message: "4 to 15 seconds",
    },
    {
      input: { model: "veo-3.1", duration_seconds: 5 },
      message: "8 seconds for Veo 3.1",
    },
    {
      input: {
        model: "veo-3.1",
        quality: "quality",
        reference_image_paths: ["reference.png"],
      },
      message: "Choose Fast or Lite",
    },
    {
      input: {
        model: "seedance-2",
        resolution: "1080p",
        reference_image_paths: ["reference.png"],
      },
      message: "does not take reference pictures at 1080p",
    },
    {
      input: {
        model: "grok-imagine-video-1.5",
        resolution: "1080p",
        reference_image_paths: ["one.png", "two.png"],
      },
      message: "up to 1 reference picture at 1080p",
    },
  ])(
    "refuses $input.model with $message before an upload or a charge",
    async (test) => {
      const server = await connectTestServer({
        key: testKey,
        respond: videoResponses(),
      });
      const result = await server.generate(test.input);
      expect(result.isError).toBe(true);
      expect(result.content[0]).toHaveProperty(
        "text",
        expect.stringContaining(test.message),
      );
      expect(server.requests).toHaveLength(0);
    },
  );

  it("changes Kling 3.0 sound without sending generate_audio", async () => {
    const server = await connectTestServer({
      key: testKey,
      respond: videoResponses(),
    });
    const result = await server.generate({
      model: "kling-v3",
      with_audio: false,
    });
    expect(result.isError).toBeUndefined();
    const create = server.requests.find((request) =>
      request.url.endsWith("/v1/videos/tasks"),
    );
    expect(await create?.json()).toEqual({
      model: "kling-v3",
      prompt: "White clouds drift past a hill.",
      resolution: "pro",
      aspect_ratio: "16:9",
      duration: 5,
      sound: false,
    });
  });
});
