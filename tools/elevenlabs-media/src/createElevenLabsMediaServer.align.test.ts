import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import { connect } from "./testing/connectElevenLabs.ts";

const scribeAnswer = {
  language_code: "en",
  text: "Kitebird flies.",
  words: [
    { text: "Kitebird", type: "word", start: 0.12, end: 0.61, logprob: 0 },
    { text: " ", type: "spacing", start: 0.61, end: 0.7, logprob: 0 },
    { text: "flies.", type: "word", start: 0.7, end: 60.12, logprob: 0 },
  ],
};

it("sends the audio to speech to text and returns the timings of the words only, with an estimated price", async () => {
  const media = await connect({
    key: "placeholder",
    respond: () => Response.json(scribeAnswer),
  });
  const audioPath = join(media.directory, "voice.wav");
  await writeFile(audioPath, Buffer.alloc(64));

  const result = await media.align({
    audio_path: audioPath,
    text: "Kitebird flies.",
  });

  const [request] = media.requests;
  expect(request?.url).toBe("https://api.elevenlabs.io/v1/speech-to-text");
  const body = await request?.text();
  expect(body).toMatch(/name="model_id"\r\n\r\nscribe_v2\r\n/);
  expect(body).toMatch(/name="timestamps_granularity"\r\n\r\nword\r\n/);
  expect(result.structuredContent).toEqual({
    files: [],
    words: [
      { text: "Kitebird", start_seconds: 0.12, end_seconds: 0.61 },
      { text: "flies.", start_seconds: 0.7, end_seconds: 60.12 },
    ],
    cost_usd: 0.0033,
    cost_is_estimate: true,
  });
});

it("refuses to align with no key and sends no request", async () => {
  const media = await connect({ respond: () => Response.error() });
  const result = await media.align({ audio_path: "/none.wav", text: "a" });
  expect(result.isError).toBe(true);
  expect(media.requests).toHaveLength(0);
});
