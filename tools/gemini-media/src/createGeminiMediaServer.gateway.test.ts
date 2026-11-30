import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import { callVideo, requestBody } from "./testing/callVideo.ts";
import { inOrder, resultText } from "./testing/connectGeminiMedia.ts";
import {
  completedInteraction,
  fakeMp4,
  inProgressInteraction,
} from "./testing/fakeInteractions.ts";

const root =
  "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
it("creates, polls and downloads a 1080p Gemini clip with only a gateway token", async () => {
  const bytes = fakeMp4({ width: 1920, height: 1080, durationSeconds: 5 });
  const result = await callVideo({
    environment: {
      YUMEKIT_MEDIA_GATEWAY_ENDPOINT: root,
      YUMEKIT_MEDIA_GATEWAY_TOKEN: "fixture",
    },
    arguments: { resolution: "1080p" },
    respond: inOrder([
      () => inProgressInteraction("lake"),
      () =>
        completedInteraction({
          id: "lake",
          video: bytes,
          uri: "https://generativelanguage.googleapis.com/v1beta/files/lake:download?alt=media",
        }),
      () => new Response(bytes),
    ]),
  });
  expect(result.result.isError).toBeUndefined();
  expect(await readFile(join(result.outputDirectory, "lake.mp4"))).toEqual(
    bytes,
  );
  expect(await requestBody(result.requests[0])).toMatchObject({
    response_format: { resolution: "1080p" },
  });
  expect(result.requests.map((request) => request.url)).toEqual([
    root + "/google-ai-studio/v1beta/interactions",
    root + "/google-ai-studio/v1beta/interactions/lake",
    root + "/google-ai-studio/v1beta/files/lake:download?alt=media",
  ]);
  for (const request of result.requests) {
    expect(request.headers.get("cf-aig-authorization")).toBe("Bearer fixture");
    expect(request.headers.has("x-goog-api-key")).toBe(false);
    expect(request.redirect).toBe("error");
  }
});

it("reports a rejected Gemini gateway request without asking for a local key", async () => {
  const result = await callVideo({
    environment: {
      YUMEKIT_MEDIA_GATEWAY_ENDPOINT: root,
      YUMEKIT_MEDIA_GATEWAY_TOKEN: "fixture",
    },
    arguments: {},
    respond: inOrder([
      () => new Response("Add GEMINI_API_KEY.", { status: 403 }),
    ]),
  });
  expect(result.result.isError).toBe(true);
  expect(resultText(result.result)).toContain(
    "The Gemini gateway returned HTTP 403.",
  );
  expect(resultText(result.result)).not.toContain("GEMINI_API_KEY");
  expect(result.requests).toHaveLength(1);
});
