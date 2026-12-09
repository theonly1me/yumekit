import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);

const sameSound = { speed: 1, normalize_loudness: false };

async function integratedLoudnessOf(file: string): Promise<number> {
  const { stderr } = await runFile("ffmpeg", [
    ...["-hide_banner", "-nostats", "-i", file],
    ...["-af", "ebur128", "-f", "null", "-"],
  ]);
  const summary = stderr.slice(stderr.lastIndexOf("Summary:"));
  return Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
}

async function secondsOf(file: string): Promise<number> {
  const { stdout } = await runFile("ffprobe", [
    ...["-v", "error", "-show_entries", "format=duration"],
    ...["-of", "csv=p=0", file],
  ]);
  return Number(stdout.trim());
}

async function voiceWithLongPause(harness: Harness): Promise<void> {
  const voice = join(harness.folder, "..", "kitebird-voice.wav");
  const words = join(harness.folder, "..", "kitebird-words.json");
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i"],
    "aevalsrc=if(between(t\\,1\\,3)\\,0\\,0.5*sin(2*PI*220*t)):d=4:s=48000",
    ...["-ac", "1", "-c:a", "pcm_s16le", voice],
  ]);
  await writeFile(
    words,
    JSON.stringify({
      words: [
        { text: "Kitebird", type: "word", start: 0.2, end: 0.8 },
        { text: "lands.", type: "word", start: 3.2, end: 3.8 },
      ],
    }),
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
}

describe("tighten_voice", () => {
  it("cuts a long pause to the longest pause and moves the later words back by the cut", async () => {
    const harness = await startHarness();
    await voiceWithLongPause(harness);

    const tightened = await harness.call({
      name: "tighten_voice",
      arguments: {
        asset_id: "narration",
        longest_pause_seconds: 0.4,
        ...sameSound,
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration-tight" },
    });

    expect(tightened.isError).toBe(false);
    expect(tightened.data).toMatchObject({
      asset_id: "narration-tight",
      from_asset_id: "narration",
      cut_count: 1,
    });
    expect(Number(tightened.data["seconds"])).toBeCloseTo(4 - 1.6, 1);
    expect(tightened.text).toContain("replace_narration");
    const [first, second] = z
      .array(
        z.object({
          text: z.string(),
          start_frame: z.number(),
          end_frame: z.number(),
        }),
      )
      .parse(words.data["words"]);
    expect(first).toMatchObject({ start_frame: 6, end_frame: 24 });
    expect(second).toMatchObject({ text: "lands." });
    expect(Math.abs((second?.start_frame ?? 0) - 48)).toBeLessThanOrEqual(1);
    expect(Math.abs((second?.end_frame ?? 0) - 66)).toBeLessThanOrEqual(1);
    expect(harness.store.read().assets[1]?.source).toMatchObject({
      spokenText: "Kitebird lands.",
    });
  });

  it("adds no asset when no pause is longer than the longest pause", async () => {
    const harness = await startHarness();
    await voiceWithLongPause(harness);

    const tightened = await harness.call({
      name: "tighten_voice",
      arguments: {
        asset_id: "narration",
        longest_pause_seconds: 3,
        ...sameSound,
      },
    });

    expect(tightened.data).toMatchObject({ cut_count: 0 });
    expect(harness.store.read().assets.map((asset) => asset.id)).toEqual([
      "narration",
    ]);
  });

  it("takes the word timings of the tighter audio from words_file", async () => {
    const harness = await startHarness();
    await voiceWithLongPause(harness);
    const wordsFile = join(harness.folder, "..", "tight-words.json");
    await writeFile(
      wordsFile,
      JSON.stringify([
        { text: "Kitebird", start: 0.2, end: 0.8 },
        { text: "lands.", start: 1.5, end: 2.1 },
      ]),
    );

    await harness.call({
      name: "tighten_voice",
      arguments: {
        asset_id: "narration",
        longest_pause_seconds: 0.4,
        words_file: wordsFile,
        ...sameSound,
      },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration-tight" },
    });

    expect(words.data["words"]).toEqual([
      { text: "Kitebird", start_frame: 6, end_frame: 24 },
      { text: "lands.", start_frame: 45, end_frame: 63 },
    ]);
  });

  it("by default cuts pauses to 0.35 seconds, plays 1.06x faster, sets -14 LUFS, and moves the words with both", async () => {
    const harness = await startHarness();
    await voiceWithLongPause(harness);

    const tightened = await harness.call({
      name: "tighten_voice",
      arguments: { asset_id: "narration" },
    });
    const words = await harness.call({
      name: "get_asset_words",
      arguments: { asset_id: "narration-tight" },
    });
    const file = join(harness.folder, "assets", "files", "narration-tight.wav");

    expect(tightened.isError).toBe(false);
    expect(await secondsOf(file)).toBeCloseTo((4 - 1.65) / 1.06, 1);
    expect(await integratedLoudnessOf(file)).toBeCloseTo(-14, 0);
    expect(tightened.data).toMatchObject({ speed: 1.06, original_seconds: 4 });
    const [, second] = z
      .array(z.object({ text: z.string(), start_frame: z.number() }))
      .parse(words.data["words"]);
    const expectedStartFrame = ((3.2 - 1.65) / 1.06) * 30;
    expect(
      Math.abs((second?.start_frame ?? 0) - expectedStartFrame),
    ).toBeLessThanOrEqual(1);
  });
});
