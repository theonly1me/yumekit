import { execFile } from "node:child_process";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);
const line = "Kitebird flies home";

async function twoSecondsOfSpeech(harness: Harness): Promise<string> {
  const path = join(harness.folder, "..", "kitebird-voice.wav");
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i", "sine=frequency=220:duration=2"],
    ...["-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", path],
  ]);
  return path;
}

async function importVoice(options: {
  speech: Record<string, unknown>;
  origin?: Record<string, unknown>;
}) {
  const harness = await startHarness();
  const result = await harness.call({
    name: "import_asset",
    arguments: {
      asset_id: "narration",
      kind: "audio",
      source_path: await twoSecondsOfSpeech(harness),
      speech: options.speech,
      ...(options.origin === undefined ? {} : { origin: options.origin }),
    },
  });
  return { harness, result };
}

describe("import_asset with the speech of a voice from a service", () => {
  it("keeps the word timings of the service in frames and records the text, voice, model, and credits", async () => {
    const { harness, result } = await importVoice({
      speech: {
        text: line,
        words: [
          { text: "Kitebird", start_seconds: 0.1, end_seconds: 0.6 },
          { text: "flies", start_seconds: 0.7, end_seconds: 1.0 },
          { text: "home", start_seconds: 1.2, end_seconds: 1.5 },
        ],
      },
      origin: {
        service: "ElevenLabs",
        item_id: "generation-1",
        model: "eleven_v4",
        voice: "voice-of-the-person",
        credits: 19,
      },
    });

    expect(result.isError).toBe(false);
    expect(result.data).toMatchObject({
      duration_frames: 60,
      word_count: 3,
      words_are_estimated: false,
    });
    expect(harness.store.read().assets[0]).toMatchObject({
      hasWords: true,
      source: {
        kind: "import",
        spokenText: line,
        origin: {
          service: "ElevenLabs",
          itemId: "generation-1",
          model: "eleven_v4",
          voice: "voice-of-the-person",
          credits: 19,
        },
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration" },
    });
    expect(JSON.stringify(words.data)).toContain(
      JSON.stringify([
        { text: "Kitebird", start_frame: 3, end_frame: 18 },
        { text: "flies", start_frame: 21, end_frame: 30 },
        { text: "home", start_frame: 36, end_frame: 45 },
      ]),
    );
  });

  it("estimates one timing for each word when the service gave none", async () => {
    const { result } = await importVoice({ speech: { text: line } });

    expect(result.isError).toBe(false);
    expect(result.data).toMatchObject({
      word_count: 3,
      words_are_estimated: true,
    });
    expect(result.text).toContain("3 word timings estimated from the sound.");
  });

  it("refuses word timings past the end of the audio and keeps no asset and no file", async () => {
    const { harness, result } = await importVoice({
      speech: {
        text: line,
        words: [{ text: "Kitebird", start_seconds: 4, end_seconds: 5 }],
      },
    });

    expect(result.isError).toBe(true);
    expect(result.text).toContain("words-not-valid");
    expect(harness.store.read().assets).toEqual([]);
    expect(await readdir(join(harness.folder, "assets", "files"))).toEqual([]);
  });

  it("refuses to place the imported voice when its words are not in the script", async () => {
    const { harness } = await importVoice({ speech: { text: line } });
    await harness.call({
      name: "set_script",
      arguments: { script: "Ledgerline sails at noon" },
    });
    const outputId = harness.store.read().project.outputs[0]?.id;

    const placed = await harness.call({
      name: "place_narration",
      arguments: {
        output_id: outputId,
        asset_id: "narration",
        start_frame: 0,
        with_captions: true,
      },
    });

    expect(placed.isError).toBe(true);
    expect(placed.text).toContain("text-not-in-the-script");
  });
});
