import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);

async function twoSecondsOfSpeech(harness: Harness): Promise<string> {
  const path = join(harness.folder, "..", "kitebird-voice.wav");
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=2"],
    ...["-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", path],
  ]);
  return path;
}

async function jsonFile(options: {
  harness: Harness;
  name: string;
  value: unknown;
}): Promise<string> {
  const path = join(options.harness.folder, "..", options.name);
  await writeFile(path, JSON.stringify(options.value));
  return path;
}

const scribe = {
  words: [
    { text: "Kitebird", type: "word", start: 0.1, end: 0.6 },
    { text: " ", type: "spacing", start: 0.6, end: 0.7 },
    { text: "flies", type: "word", start: 0.7, end: 1.0 },
    { text: " ", type: "spacing", start: 1.0, end: 1.2 },
    { text: "home.", type: "word", start: 1.2, end: 1.5 },
  ],
};

describe("word timings from a file", () => {
  it("imports a voice with the words of a Scribe file and no text", async () => {
    const harness = await startHarness();

    const result = await harness.call({
      name: "import_asset",
      arguments: {
        asset_id: "narration",
        kind: "audio",
        source_path: await twoSecondsOfSpeech(harness),
        speech: {
          words_file: await jsonFile({
            harness,
            name: "scribe.json",
            value: scribe,
          }),
        },
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration" },
    });

    expect(result.data).toMatchObject({
      word_count: 3,
      words_are_estimated: false,
    });
    expect(harness.store.read().assets[0]?.source).toMatchObject({
      spokenText: "Kitebird flies home.",
    });
    expect(words.text).toContain("home.");
  });

  it("replaces estimated timings from a file of milliseconds with no server", async () => {
    const harness = await startHarness();
    await harness.call({
      name: "import_asset",
      arguments: {
        asset_id: "narration",
        kind: "audio",
        source_path: await twoSecondsOfSpeech(harness),
        speech: { text: "Kitebird flies home." },
      },
    });

    const aligned = await harness.call({
      name: "align_words",
      arguments: {
        asset_id: "narration",
        replace_estimate: true,
        words_file: await jsonFile({
          harness,
          name: "milliseconds.json",
          value: {
            words: [
              { text: "Kitebird", start: 300, end: 600, confidence: 0.9 },
              { text: "flies", start: 900, end: 1200, confidence: 0.9 },
              { text: "home.", start: 1500, end: 1800, confidence: 0.9 },
            ],
          },
        }),
      },
    });

    expect(aligned.isError).toBe(false);
    expect(aligned.text).toContain("at no cost");
    expect(harness.store.read().assets[0]).toMatchObject({ hasWords: true });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration" },
    });
    expect(words.data).toMatchObject({
      words: [
        { text: "Kitebird", start_frame: 9 },
        { text: "flies", start_frame: 27 },
        { text: "home.", start_frame: 45 },
      ],
    });
  });
});
