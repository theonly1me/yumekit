import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { promisify } from "node:util";
import { fail, succeed, type Outcome } from "../../outcome.js";
import type { RenderFailure } from "../../renderFailure.js";
import { probeMedia } from "../probeMedia.js";
import {
  keptSpansOf,
  pauseCutsOf,
  silencesOf,
  type TimeSpan,
} from "./pauseCuts.js";

export { secondsAfterCuts, type TimeSpan } from "./pauseCuts.js";

const runFile = promisify(execFile);

const tailLength = 600;

export interface TightenedSpeech {
  file: string;
  cuts: TimeSpan[];
  originalSeconds: number;
  seconds: number;
}

function stderrOf(error: unknown): string {
  return error instanceof Error &&
    "stderr" in error &&
    typeof error.stderr === "string"
    ? error.stderr
    : String(error);
}

function joinGraphOf(kept: TimeSpan[]): string {
  const labels = kept.map((...[, index]) => `[part${String(index)}]`);
  return [
    `[0:a]asplit=${String(kept.length)}${kept.map((...[, index]) => `[from${String(index)}]`).join("")}`,
    ...kept.map(
      (...[span, index]) =>
        `[from${String(index)}]atrim=start=${String(span.startSeconds)}:end=${String(span.endSeconds)},asetpts=PTS-STARTPTS${labels[index] ?? ""}`,
    ),
    `${labels.join("")}concat=n=${String(kept.length)}:v=0:a=1[tight]`,
  ].join(";");
}

export async function tightenSpeech(options: {
  file: string;
  target: string;
  longestPauseSeconds: number;
  silenceDecibels: number;
}): Promise<Outcome<TightenedSpeech, RenderFailure>> {
  const probed = await probeMedia({ file: options.file });
  if (!probed.ok) return probed;
  const durationSeconds = probed.value.durationSeconds ?? 0;
  try {
    const { stderr } = await runFile("ffmpeg", [
      ...["-hide_banner", "-nostats", "-i", options.file, "-vn"],
      "-af",
      `silencedetect=noise=${String(options.silenceDecibels)}dB:d=${String(options.longestPauseSeconds)}`,
      ...["-f", "null", "-"],
    ]);
    const cuts = pauseCutsOf({
      silences: silencesOf({ log: stderr, durationSeconds }),
      longestPauseSeconds: options.longestPauseSeconds,
    });
    const kept = keptSpansOf({ cuts, durationSeconds });
    await mkdir(dirname(options.target), { recursive: true });
    await runFile("ffmpeg", [
      ...["-v", "error", "-y", "-i", options.file, "-vn"],
      ...["-filter_complex", joinGraphOf(kept), "-map", "[tight]"],
      ...["-c:a", "pcm_s16le", "-ar", "48000", options.target],
    ]);
    const removed = cuts.reduce(
      (...[total, cut]) => total + cut.endSeconds - cut.startSeconds,
      0,
    );
    return succeed({
      file: options.target,
      cuts,
      originalSeconds: durationSeconds,
      seconds: durationSeconds - removed,
    });
  } catch (error) {
    return fail({
      kind: "encode-failed",
      stderrTail: stderrOf(error).slice(-tailLength),
      message: `FFmpeg cannot shorten the pauses of "${options.file}".`,
      hint: "Check that the file is a complete audio file with speech.",
    });
  }
}
