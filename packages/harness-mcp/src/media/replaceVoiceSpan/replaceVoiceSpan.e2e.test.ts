import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);

const sineAtHalfLevelDecibels = 20 * Math.log10(0.5 / Math.SQRT2);

async function tone(options: {
  file: string;
  frequency: number;
  level: number;
  seconds: number;
}): Promise<void> {
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i"],
    `aevalsrc=${String(options.level)}*sin(2*PI*${String(options.frequency)}*t):d=${String(options.seconds)}:s=48000`,
    ...["-ac", "1", "-c:a", "pcm_s16le", options.file],
  ]);
}

async function meanLevelOf(options: {
  file: string;
  startSeconds: number;
  seconds: number;
}): Promise<number> {
  const { stderr } = await runFile("ffmpeg", [
    ...["-hide_banner", "-nostats", "-ss", String(options.startSeconds)],
    ...["-t", String(options.seconds), "-i", options.file],
    ...["-af", "volumedetect", "-f", "null", "-"],
  ]);
  return Number(/mean_volume: (-?[\d.]+) dB/.exec(stderr)?.[1]);
}

async function voiceAndQuietLine(harness: Harness): Promise<string> {
  const voice = join(harness.folder, "..", "kitebird-voice.wav");
  const words = join(harness.folder, "..", "kitebird-words.json");
  const line = join(harness.folder, "..", "kitebird-line.wav");
  await tone({ file: voice, frequency: 220, level: 0.5, seconds: 4 });
  await tone({ file: line, frequency: 330, level: 0.1, seconds: 1.5 });
  await writeFile(
    words,
    JSON.stringify([
      { text: "Kitebird", start: 0.2, end: 0.8 },
      { text: "lands", start: 1.2, end: 1.8 },
      { text: "on", start: 2.2, end: 2.8 },
      { text: "water.", start: 3.2, end: 3.8 },
    ]),
  );
  await harness.call({
    name: "import_asset",
    arguments: {
      asset_id: "narration",
      kind: "audio",
      source_path: voice,
      speech: { words_file: words },
    },
  });
  return line;
}

describe("replace_voice_span", () => {
  it("splices a quiet new line into one span at the level of the old span, and moves the later words by the change in length", async () => {
    const harness = await startHarness();
    const line = await voiceAndQuietLine(harness);

    const fixed = await harness.call({
      name: "replace_voice_span",
      arguments: {
        asset_id: "narration",
        start_seconds: 1,
        end_seconds: 3,
        new_audio_path: line,
        new_text: "glides over",
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration-fixed" },
    });
    const file = join(harness.folder, "assets", "files", "narration-fixed.wav");

    expect(fixed.isError).toBe(false);
    expect(Number(fixed.data["seconds"])).toBeCloseTo(3.5, 1);
    const newPartLevel = await meanLevelOf({
      file,
      startSeconds: 1.1,
      seconds: 1.3,
    });
    expect(Math.abs(newPartLevel - sineAtHalfLevelDecibels)).toBeLessThan(1);
    const timed = z
      .array(
        z.object({
          text: z.string(),
          start_frame: z.number(),
          end_frame: z.number(),
        }),
      )
      .parse(words.data["words"]);
    expect(timed.map((word) => word.text)).toEqual([
      "Kitebird",
      "glides",
      "over",
      "water.",
    ]);
    expect(timed[3]).toEqual({
      text: "water.",
      start_frame: 81,
      end_frame: 99,
    });
    expect(harness.store.read().assets[1]?.source).toMatchObject({
      spokenText: "Kitebird glides over water.",
    });
  });

  it("keeps the first voice and its words", async () => {
    const harness = await startHarness();
    const line = await voiceAndQuietLine(harness);

    await harness.call({
      name: "replace_voice_span",
      arguments: {
        asset_id: "narration",
        start_seconds: 1,
        end_seconds: 3,
        new_audio_path: line,
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration" },
    });

    expect(harness.store.read().assets.map((asset) => asset.id)).toEqual([
      "narration",
      "narration-fixed",
    ]);
    expect(
      Array.isArray(words.data["words"]) ? words.data["words"].length : 0,
    ).toBe(4);
  });

  it("takes the new words from the word timings of new_audio_asset_id", async () => {
    const harness = await startHarness();
    const line = await voiceAndQuietLine(harness);
    const lineWords = join(harness.folder, "..", "line-words.json");
    await writeFile(
      lineWords,
      JSON.stringify([{ text: "soars", start: 0.5, end: 1 }]),
    );
    await harness.call({
      name: "import_asset",
      arguments: {
        asset_id: "line",
        kind: "audio",
        source_path: line,
        speech: { words_file: lineWords },
      },
    });

    await harness.call({
      name: "replace_voice_span",
      arguments: {
        asset_id: "narration",
        start_seconds: 1,
        end_seconds: 3,
        new_audio_asset_id: "line",
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration-fixed" },
    });

    expect(words.data["words"]).toContainEqual({
      text: "soars",
      start_frame: 45,
      end_frame: 60,
    });
  });
});
