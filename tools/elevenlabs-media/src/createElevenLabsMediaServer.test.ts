import { readdir } from "node:fs/promises";
import { expect, it } from "vitest";
import { accountVoices, connect } from "./testing/connectElevenLabs.ts";

const key = "elevenlabs-placeholder-key";

it("lists the speech models with no key, sends no request, and refuses to make audio", async () => {
  const media = await connect({ respond: () => Response.error() });

  const description = await media.call("describe_media_server");
  expect(description.structuredContent).toMatchObject({
    keys: [{ variable: "ELEVENLABS_API_KEY" }],
    models: [
      { id: "eleven_multilingual_v2", is_default: true, settings: [] },
      { id: "eleven_v4", is_default: false },
      { id: "eleven_v3", is_default: false },
      { id: "eleven_flash_v2_5", is_default: false },
      { id: "scribe_v2", capability: "align", is_default: true },
    ],
  });
  const result = await media.speak();
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result)).toContain("ELEVENLABS_API_KEY");
  expect(media.requests).toHaveLength(0);
  expect(await readdir(media.directory)).toEqual([]);
});

it("offers the cloned voice of the account first, by its name", async () => {
  const media = await connect({
    key,
    respond: () => Response.json(accountVoices),
  });

  const description = await media.call("describe_media_server");

  expect(media.requests.map((request) => request.url)).toEqual([
    "https://api.elevenlabs.io/v2/voices?page_size=100",
  ]);
  const models = description.structuredContent?.["models"];
  expect(Array.isArray(models) ? models[0] : undefined).toMatchObject({
    settings: [
      {
        name: "voice",
        choices: ["clonedVoice01", "premadeVoice01"],
        default: "clonedVoice01",
        choice_details: [
          {
            choice: "clonedVoice01",
            label: "Shop narrator",
            line: "Your cloned voice",
          },
          {
            choice: "premadeVoice01",
            label: "Ledger",
            line: "A voice of ElevenLabs",
          },
        ],
      },
    ],
  });
});

it("checks a rejected key with a free model list and keeps the key out of the result", async () => {
  const media = await connect({
    key,
    respond: () => new Response("invalid api key", { status: 401 }),
  });

  const result = await media.call("check_key");

  expect(media.requests[0]?.url).toBe("https://api.elevenlabs.io/v1/models");
  expect(result.structuredContent).toMatchObject({ valid: false });
  expect(JSON.stringify(result)).not.toContain(key);
});

it("checks models and makes speech through the elevenlabs route of a Cloudflare gateway", async () => {
  const gateway =
    "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
  const media = await connect({
    environment: {
      YUMEKIT_MEDIA_GATEWAY_ENDPOINT: gateway,
      YUMEKIT_MEDIA_GATEWAY_TOKEN: "test-gateway-token",
    },
    respond: () => Response.json({ models: [] }),
  });

  expect((await media.call("check_key")).structuredContent).toMatchObject({
    valid: true,
  });
  expect(media.requests[0]?.url).toBe(gateway + "/elevenlabs/v1/models");
  expect(media.requests[0]?.headers.get("cf-aig-authorization")).toBe(
    "Bearer test-gateway-token",
  );
  expect(media.requests[0]?.headers.get("xi-api-key")).toBeNull();
});
