import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import {
  connect,
  hindiText,
  oneSecondOfAudio,
} from "./testing/connectSarvam.ts";
const key = "sarvam-placeholder-key";

it("lists both Bulbul models without a key and refuses to make audio", async () => {
  const media = await connect({ respond: () => Response.error() });

  expect(
    (await media.call("describe_media_server")).structuredContent,
  ).toMatchObject({
    keys: [{ variable: "SARVAM_API_KEY" }],
    models: [
      { capability: "speech", id: "bulbul:v4-flash", is_default: true },
      { capability: "speech", id: "bulbul:v3", is_default: false },
    ],
  });
  const result = await media.speak();
  expect(result.isError).toBe(true);
  expect(JSON.stringify(result)).toContain("SARVAM_API_KEY");
  expect(media.requests).toHaveLength(0);
  expect(await readdir(media.directory)).toEqual([]);
});

it("sends Hindi text, speaker, and pace to Bulbul and writes a playable WAV", async () => {
  const wav = oneSecondOfAudio();
  const media = await connect({
    key,
    respond: () => Response.json({ audios: [wav.toString("base64")] }),
  });

  const result = await media.speak({
    language_code: "hi-IN",
    voice: "shubh_hi_stories_mixed",
    speed: 1.2,
  });

  expect(media.requests).toHaveLength(1);
  const [request] = media.requests;
  expect(request?.url).toBe("https://api.sarvam.ai/text-to-speech");
  expect(request?.method).toBe("POST");
  expect(request?.headers.get("api-subscription-key")).toBe(key);
  expect(await request?.json()).toEqual({
    text: hindiText,
    language_code: "hi-IN",
    model: "bulbul:v4-flash",
    speaker: "shubh_hi_stories_mixed",
    pace: 1.2,
    output_audio_codec: "wav",
  });
  const path = join(media.directory, "voice.wav");
  expect(result.structuredContent).toMatchObject({
    files: [{ path, kind: "audio", duration_seconds: 1 }],
    cost_is_estimate: true,
  });
  expect(result.structuredContent?.["cost_usd"]).toBeCloseTo(0.000149, 6);
  expect(await readFile(path)).toEqual(wav);
});

it("rejects a voice for the wrong model and text past the Sarvam limit before sending a request", async () => {
  const media = await connect({ key, respond: () => Response.error() });

  expect(
    (await media.speak({ model: "bulbul:v3", voice: "shubh_hi_stories_mixed" }))
      .isError,
  ).toBe(true);
  const tooLong = await media.speak({ text: "अ".repeat(2501) });
  expect(tooLong.isError).toBe(true);
  expect(JSON.stringify(tooLong)).toContain("2,500 characters");
  expect(media.requests).toHaveLength(0);
});

it("checks a rejected key with a free model list request and keeps the key out of the result", async () => {
  const media = await connect({
    key,
    respond: () => Response.json({ error: { message: key } }, { status: 403 }),
  });

  const result = await media.call("check_key");

  expect(result.structuredContent).toMatchObject({ valid: false });
  expect(JSON.stringify(result)).not.toContain(key);
  expect(media.requests).toHaveLength(1);
  const [request] = media.requests;
  expect(request?.method).toBe("GET");
  expect(request?.url).toBe("https://api.sarvam.ai/v2/models");
  expect(request?.headers.get("api-subscription-key")).toBe(key);
});

it("reports exhausted credits without copying provider error text", async () => {
  const media = await connect({
    key,
    respond: () => Response.json({ error: { message: key } }, { status: 402 }),
  });

  const result = await media.speak();

  expect(result.isError).toBe(true);
  expect(result._meta).toMatchObject({
    "yumekit/failure": "usage-limit-reached",
  });
  expect(JSON.stringify(result)).not.toContain(key);
  expect(await readdir(media.directory)).toEqual([]);
});

it("refuses an invalid WAV and leaves no file", async () => {
  const media = await connect({
    key,
    respond: () => Response.json({ audios: ["dGV4dA=="] }),
  });

  const result = await media.speak();

  expect(result.isError).toBe(true);
  expect(JSON.stringify(result)).toContain("invalid WAV");
  expect(await readdir(media.directory)).toEqual([]);
});
