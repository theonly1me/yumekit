import { expect, it } from "vitest";
import { connect, oneSecondOfAudio } from "./testing/connectSarvam.ts";

it("checks models and makes speech through the Sarvam custom provider", async () => {
  const gateway =
    "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
  const media = await connect({
    environment: {
      YUMEKIT_MEDIA_GATEWAY_ENDPOINT: gateway,
      YUMEKIT_MEDIA_GATEWAY_TOKEN: "test-gateway-token",
    },
    respond: () =>
      Response.json({ audios: [oneSecondOfAudio().toString("base64")] }),
  });
  expect((await media.call("check_key")).structuredContent).toMatchObject({
    valid: true,
  });
  expect((await media.speak()).isError).toBeFalsy();
  expect(media.requests.map((request) => request.url)).toEqual([
    gateway + "/custom-sarvam-api/v2/models",
    gateway + "/custom-sarvam-api/text-to-speech",
  ]);
  for (const request of media.requests) {
    expect(request.headers.get("cf-aig-authorization")).toBe(
      "Bearer test-gateway-token",
    );
    expect(request.headers.get("api-subscription-key")).toBeNull();
  }
});
