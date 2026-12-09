import { execFile } from "node:child_process";
import { promisify } from "node:util";

const runFile = promisify(execFile);

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoxPixels {
  largestValue: number;
  meanValue: number;
  edgeStrength: number;
}

export async function boxPixelsOf(options: {
  file: string;
  seconds: number;
  box: Box;
}): Promise<BoxPixels> {
  const { box } = options;
  const { stdout } = await runFile(
    "ffmpeg",
    [
      ...["-v", "error", "-ss", String(options.seconds), "-i", options.file],
      ...["-frames:v", "1", "-vf"],
      `crop=${String(box.width)}:${String(box.height)}:${String(box.x)}:${String(box.y)},format=gray`,
      ...["-f", "rawvideo", "-"],
    ],
    { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 },
  );
  const values = [...stdout];
  const meanValue =
    values.reduce((...[total, value]) => total + value, 0) / values.length;
  const steps = values.flatMap((...[value, index]) =>
    (index + 1) % box.width === 0
      ? []
      : [Math.abs((values[index + 1] ?? value) - value)],
  );
  return {
    largestValue: Math.max(...values),
    meanValue,
    edgeStrength:
      steps.reduce((...[total, step]) => total + step, 0) / steps.length,
  };
}
