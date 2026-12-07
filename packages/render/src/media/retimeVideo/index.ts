import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { fail, succeed, type Outcome } from "../../outcome.js";
import type { RenderFailure } from "../../renderFailure.js";

const runFile = promisify(execFile);

const tailLength = 600;

export interface RetimeSpan {
  fromSeconds: number;
  toSeconds: number;
  outSeconds: number;
}

function stderrOf(error: unknown): string {
  return error instanceof Error &&
    "stderr" in error &&
    typeof error.stderr === "string"
    ? error.stderr
    : String(error);
}

function retimeGraphOf(options: {
  spans: RetimeSpan[];
  framesPerSecond: number;
}): string {
  const { spans } = options;
  const parts = spans.map((...[, index]) => `[part${String(index)}]`);
  return [
    `[0:v]split=${String(spans.length)}${spans.map((...[, index]) => `[from${String(index)}]`).join("")}`,
    ...spans.map(
      (...[span, index]) =>
        `[from${String(index)}]trim=start=${String(span.fromSeconds)}:end=${String(span.toSeconds)},setpts=(PTS-STARTPTS)*${String(span.outSeconds / (span.toSeconds - span.fromSeconds))}${parts[index] ?? ""}`,
    ),
    `${parts.join("")}concat=n=${String(spans.length)}:v=1:a=0,fps=${String(options.framesPerSecond)}[fitted]`,
  ].join(";");
}

export async function retimeVideo(options: {
  file: string;
  target: string;
  spans: RetimeSpan[];
  framesPerSecond: number;
}): Promise<Outcome<{ file: string; seconds: number }, RenderFailure>> {
  try {
    await mkdir(dirname(options.target), { recursive: true });
    await runFile("ffmpeg", [
      ...["-v", "error", "-y", "-i", options.file],
      ...["-filter_complex", retimeGraphOf(options), "-map", "[fitted]", "-an"],
      ...["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16"],
      options.target,
    ]);
    return succeed({
      file: options.target,
      seconds: options.spans.reduce(
        (...[total, span]) => total + span.outSeconds,
        0,
      ),
    });
  } catch (error) {
    return fail({
      kind: "encode-failed",
      stderrTail: stderrOf(error).slice(-tailLength),
      message: `FFmpeg cannot change the timing of "${options.file}".`,
      hint: "Check that the file is a complete video file.",
    });
  }
}
