import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { probeMedia, retimeVideo } from "../../index.js";
import { temporaryFolder } from "../../testing/renderProject.js";

const runFile = promisify(execFile);
const pixelsPerSecond = 60;
const framesPerSecond = 30;

async function clockVideo(folder: string): Promise<string> {
  const file = join(folder, "clock.mp4");
  await runFile("ffmpeg", [
    ...["-v", "error", "-y"],
    ...["-f", "lavfi", "-i", "color=c=black:s=320x16:r=30:d=4"],
    ...["-f", "lavfi", "-i", "color=c=red:s=2x16:r=30:d=4"],
    ...[
      "-filter_complex",
      `[0:v][1:v]overlay=x=t*${String(pixelsPerSecond)}:y=0:shortest=1`,
    ],
    ...["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "10", file],
  ]);
  return file;
}

async function clipSecondsShownAt(options: {
  file: string;
  seconds: number;
}): Promise<number> {
  const { stdout } = await runFile(
    "ffmpeg",
    [
      ...["-v", "error", "-ss", String(options.seconds), "-i", options.file],
      ...["-frames:v", "1", "-vf", "crop=320:2:0:8,format=rgb24"],
      ...["-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
    ],
    { encoding: "buffer" },
  );
  const redColumns = Array.from(
    { length: 320 },
    (...[, column]) => column,
  ).filter((column) => {
    const red = stdout[column * 3] ?? 0;
    const green = stdout[column * 3 + 1] ?? 0;
    return red > 120 && green < 100;
  });
  const center =
    redColumns.reduce((...[sum, column]) => sum + column, 0) /
    Math.max(1, redColumns.length);
  return center / pixelsPerSecond;
}

describe("retimeVideo", () => {
  it("shows each anchor moment of the clip at its new time, within one frame", async () => {
    const folder = await temporaryFolder();
    const file = await clockVideo(folder);
    const target = join(folder, "fitted.mp4");

    const fitted = await retimeVideo({
      file,
      target,
      framesPerSecond,
      spans: [
        { fromSeconds: 0, toSeconds: 1, outSeconds: 1 },
        { fromSeconds: 1, toSeconds: 2, outSeconds: 1.5 },
        { fromSeconds: 2, toSeconds: 3.5, outSeconds: 1 },
      ],
    });

    expect(fitted.ok).toBe(true);
    const probed = await probeMedia({ file: target });
    expect(probed.ok && probed.value.hasAudio).toBe(false);
    for (const anchor of [
      { outSeconds: 1.2, clipSeconds: 1 + 0.2 / 1.5 },
      { outSeconds: 2.5, clipSeconds: 2 },
      { outSeconds: 3, clipSeconds: 2.75 },
    ]) {
      const shown = await clipSecondsShownAt({
        file: target,
        seconds: anchor.outSeconds,
      });
      expect(Math.abs(shown - anchor.clipSeconds)).toBeLessThanOrEqual(
        1.5 / framesPerSecond,
      );
    }
  });
});
