import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";

const runFile = promisify(execFile);

async function clipAndVoice(harness: Harness): Promise<string> {
  const clip = join(harness.folder, "..", "kitebird-clip.mp4");
  const voice = join(harness.folder, "..", "kitebird-voice.wav");
  const voiceWords = join(harness.folder, "..", "kitebird-voice-words.json");
  const clipWords = join(harness.folder, "..", "kitebird-clip-words.json");
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i", "testsrc=s=160x90:r=30:d=4"],
    ...["-c:v", "libx264", "-pix_fmt", "yuv420p", clip],
  ]);
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i"],
    "sine=frequency=220:duration=5",
    ...["-ac", "1", "-c:a", "pcm_s16le", voice],
  ]);
  await writeFile(
    voiceWords,
    JSON.stringify([
      { text: "Kitebird", start: 1, end: 1.5 },
      { text: "lands", start: 3, end: 3.5 },
      { text: "softly.", start: 4, end: 4.5 },
    ]),
  );
  await writeFile(
    clipWords,
    JSON.stringify([
      { text: "Kitebird,", start: 0.5, end: 1 },
      { text: "uh,", start: 1.2, end: 1.4 },
      { text: "lands", start: 2, end: 2.5 },
      { text: "softly", start: 3, end: 3.5 },
    ]),
  );
  await harness.call({
    name: "import_asset",
    arguments: { asset_id: "take", kind: "video", source_path: clip },
  });
  await harness.call({
    name: "import_asset",
    arguments: {
      asset_id: "narration",
      kind: "audio",
      source_path: voice,
      speech: { words_file: voiceWords },
    },
  });
  return clipWords;
}

describe("fit_clip_to_voice", () => {
  it("pairs the shared words and makes a silent clip that starts where the voice needs it", async () => {
    const harness = await startHarness();
    const clipWords = await clipAndVoice(harness);

    const fitted = await harness.call({
      name: "fit_clip_to_voice",
      arguments: {
        clip_asset_id: "take",
        voice_asset_id: "narration",
        clip_words_file: clipWords,
      },
    });

    expect(fitted.isError).toBe(false);
    expect(fitted.data).toMatchObject({
      asset_id: "take-fit",
      voice_start_seconds: 0.5,
      anchor_count: 3,
      slowest_rate: 0.75,
      fastest_rate: 1,
    });
    expect(
      Math.abs(Number(fitted.data["duration_frames"]) - 135),
    ).toBeLessThanOrEqual(1);
    expect(fitted.text).toContain(
      "Start its clip 0.5 seconds after the start of the voice.",
    );
    expect(fitted.text).not.toContain("can look odd");
  });

  it("warns about a part that plays much slower, and fails with fewer than two anchors", async () => {
    const harness = await startHarness();
    await clipAndVoice(harness);

    const slow = await harness.call({
      name: "fit_clip_to_voice",
      arguments: {
        clip_asset_id: "take",
        voice_asset_id: "narration",
        anchors: [
          { clip_seconds: 1, voice_seconds: 1 },
          { clip_seconds: 2, voice_seconds: 3 },
        ],
      },
    });
    const none = await harness.call({
      name: "fit_clip_to_voice",
      arguments: {
        clip_asset_id: "take",
        voice_asset_id: "narration",
        new_asset_id: "take-again",
      },
    });

    expect(slow.data).toMatchObject({
      slowest_rate: 0.5,
      slow_voice_seconds: [1],
    });
    expect(slow.text).toContain("can look odd");
    expect(none.data).toMatchObject({ kind: "clip-words-missing" });
  });
});
