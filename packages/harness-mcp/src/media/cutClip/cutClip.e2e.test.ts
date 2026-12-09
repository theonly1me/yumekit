import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { boxPixelsOf } from "../../testing/framePixels.js";
import { startHarness, type Harness } from "../../testing/harnessFixture.js";
import { probeVideo } from "../../testing/probeVideo.js";

const runFile = promisify(execFile);

const face = { x: 160, y: 120, width: 120, height: 100 };
const label = { x: 0, y: 0, width: 100, height: 80 };
const lateLabel = { x: 220, y: 0, width: 80, height: 60 };

async function importBars(harness: Harness): Promise<void> {
  const video = join(harness.folder, "..", "kitebird-bars.mp4");
  await runFile("ffmpeg", [
    ...[
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=320x240:rate=25:d=3",
    ],
    ...["-f", "lavfi", "-i", "sine=frequency=440:duration=3"],
    ...[
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-shortest",
      video,
    ],
  ]);
  await harness.call({
    name: "import_asset",
    arguments: { asset_id: "bars", kind: "video", source_path: video },
  });
}

describe("cut_clip", () => {
  it("cuts a muted clip at the project frame rate, with black and blurred regions where and when they are asked for", async () => {
    const harness = await startHarness();
    await importBars(harness);

    const cut = await harness.call({
      name: "cut_clip",
      arguments: {
        asset_id: "bars",
        start_seconds: 0.5,
        end_seconds: 2.5,
        hide_regions: [
          { ...label, mode: "black" },
          { ...face, mode: "blur" },
          { ...lateLabel, mode: "black", start_seconds: 1.5 },
        ],
      },
    });
    const file = join(harness.folder, "assets", "files", "bars-cut.mp4");
    const source = join(harness.folder, "assets", "files", "bars.mp4");
    const streams = await probeVideo(file);

    expect(cut.isError).toBe(false);
    expect(streams.map((stream) => stream.codec_type)).toEqual(["video"]);
    expect(streams[0]).toMatchObject({
      codec_name: "h264",
      r_frame_rate: "30/1",
      nb_read_frames: "60",
    });
    expect(
      (await boxPixelsOf({ file, seconds: 0.2, box: label })).largestValue,
    ).toBeLessThanOrEqual(20);
    const blurred = await boxPixelsOf({ file, seconds: 0.2, box: face });
    const sharp = await boxPixelsOf({ file: source, seconds: 0.7, box: face });
    expect(sharp.edgeStrength).toBeGreaterThan(4);
    expect(blurred.edgeStrength).toBeLessThan(sharp.edgeStrength / 4);
    expect(
      (await boxPixelsOf({ file, seconds: 0.2, box: lateLabel })).largestValue,
    ).toBeGreaterThan(100);
    expect(
      (await boxPixelsOf({ file, seconds: 1.5, box: lateLabel })).largestValue,
    ).toBeLessThanOrEqual(20);
  });

  it("keeps the sound when keep_sound is true", async () => {
    const harness = await startHarness();
    await importBars(harness);

    await harness.call({
      name: "cut_clip",
      arguments: {
        asset_id: "bars",
        start_seconds: 1,
        end_seconds: 2,
        keep_sound: true,
      },
    });
    const streams = await probeVideo(
      join(harness.folder, "assets", "files", "bars-cut.mp4"),
    );

    expect(streams.map((stream) => stream.codec_type).sort()).toEqual([
      "audio",
      "video",
    ]);
  });

  it("makes a safe copy of a still with a black region and leaves the rest of the picture", async () => {
    const harness = await startHarness();
    const still = join(harness.folder, "..", "kitebird-still.png");
    await runFile("ffmpeg", [
      ...["-v", "error", "-f", "lavfi", "-i", "color=c=white:size=320x240"],
      ...["-frames:v", "1", still],
    ]);
    await harness.call({
      name: "import_asset",
      arguments: { asset_id: "still", kind: "image", source_path: still },
    });

    const safe = await harness.call({
      name: "cut_clip",
      arguments: {
        asset_id: "still",
        hide_regions: [{ ...label, mode: "black" }],
      },
    });
    const file = join(harness.folder, "assets", "files", "still-safe.png");

    expect(safe.data).toMatchObject({
      asset_id: "still-safe",
      kind: "image",
      hidden_region_count: 1,
    });
    expect(
      (await boxPixelsOf({ file, seconds: 0, box: label })).largestValue,
    ).toBe(0);
    const rest = { x: 120, y: 100, width: 100, height: 100 };
    const kept = await boxPixelsOf({ file, seconds: 0, box: rest });
    const first = await boxPixelsOf({ file: still, seconds: 0, box: rest });
    expect(first.meanValue).toBeGreaterThan(240);
    expect(kept.meanValue).toBe(first.meanValue);
  });
});
