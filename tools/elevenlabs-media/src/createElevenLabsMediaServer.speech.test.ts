import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import { connect, timedSpeechOf } from "./testing/connectElevenLabs.ts";

const key = "elevenlabs-placeholder-key";

it("sends the text, model, and voice to the timestamps endpoint and turns the character times into word times", async () => {
  const media = await connect({
    key,
    respond: () => Response.json(timedSpeechOf("Kitebird flies home")),
  });

  const result = await media.speak({ voice: "clonedVoice01", stability: 0.4 });

  expect(media.requests).toHaveLength(1);
  const [request] = media.requests;
  expect(request?.url).toBe(
    "https://api.elevenlabs.io/v1/text-to-speech/clonedVoice01/with-timestamps?output_format=pcm_24000",
  );
  expect(request?.headers.get("xi-api-key")).toBe(key);
  expect(await request?.json()).toEqual({
    text: "Kitebird flies home",
    model_id: "eleven_multilingual_v2",
    voice_settings: { stability: 0.4 },
  });
  const path = join(media.directory, "voice.wav");
  expect(result.structuredContent).toMatchObject({
    files: [{ path, kind: "audio", duration_seconds: 1 }],
    words: [
      { text: "Kitebird", start_seconds: 0, end_seconds: 0.5 },
      { text: "flies", start_seconds: 0.5625, end_seconds: 0.875 },
      { text: "home", start_seconds: 0.9375, end_seconds: 1.1875 },
    ],
    cost_is_estimate: true,
  });
  expect(result.structuredContent?.["cost_usd"]).toBeCloseTo(0.00152, 8);
  const wav = await readFile(path);
  expect(wav.toString("ascii", 0, 4)).toBe("RIFF");
  expect(wav.readUInt32LE(24)).toBe(24_000);
  expect(wav.length).toBe(44 + 48_000);
});

it("sends the spelling of a pronunciation and keeps the word of the script in the word times", async () => {
  const media = await connect({
    key,
    respond: () => Response.json(timedSpeechOf("hoe she flies.")),
  });

  const result = await media.speak({
    text: "Hoshi flies.",
    voice: "clonedVoice01",
    pronunciations: { Hoshi: "hoe she" },
  });

  expect(await media.requests[0]?.json()).toMatchObject({
    text: "hoe she flies.",
  });
  expect(result.structuredContent?.["words"]).toEqual([
    { text: "Hoshi", start_seconds: 0, end_seconds: 0.4375 },
    { text: "flies.", start_seconds: 0.5, end_seconds: 0.875 },
  ]);
});

it("uses the first cloned voice of the account when the call names no voice", async () => {
  const media = await connect({
    key,
    respond: (request) =>
      request.url.includes("/v2/voices")
        ? Response.json({
            voices: [
              {
                voice_id: "premadeVoice01",
                name: "Ledger",
                category: "premade",
              },
              { voice_id: "clonedVoice01", name: "Shop", category: "cloned" },
            ],
          })
        : Response.json(timedSpeechOf("Kitebird flies home")),
  });

  expect((await media.speak()).isError).toBeFalsy();
  expect(media.requests[1]?.url).toContain("/text-to-speech/clonedVoice01/");
});

it("refuses instructions, a language for Multilingual v2, and text past the model limit before any request", async () => {
  const media = await connect({ key, respond: () => Response.error() });

  const refusals = [
    await media.speak({ voice: "clonedVoice01", instructions: "warm" }),
    await media.speak({ voice: "clonedVoice01", language_code: "hi" }),
    await media.speak({
      voice: "clonedVoice01",
      model: "eleven_v3",
      text: "a".repeat(5001),
    }),
  ];

  expect(refusals.map((result) => result.isError)).toEqual([true, true, true]);
  expect(JSON.stringify(refusals[2])).toContain("5,000 characters");
  expect(media.requests).toHaveLength(0);
  expect(await readdir(media.directory)).toEqual([]);
});

it("returns the audio with no word times when ElevenLabs sends no alignment", async () => {
  const media = await connect({
    key,
    respond: () =>
      Response.json({
        ...timedSpeechOf("Kitebird flies home"),
        alignment: null,
      }),
  });

  const result = await media.speak({ voice: "clonedVoice01" });

  expect(result.isError).toBeFalsy();
  expect(result.structuredContent).not.toHaveProperty("words");
});

it("marks used up credits as a usage limit and names no key", async () => {
  const media = await connect({
    key,
    respond: () =>
      Response.json(
        { detail: { status: "quota_exceeded", message: "No credits left." } },
        { status: 401 },
      ),
  });

  const result = await media.speak({ voice: "clonedVoice01" });

  expect(result.isError).toBe(true);
  expect(result._meta).toEqual({ "yumekit/failure": "usage-limit-reached" });
  expect(JSON.stringify(result)).toContain("credits of this plan are used up");
  expect(JSON.stringify(result)).not.toContain(key);
});
