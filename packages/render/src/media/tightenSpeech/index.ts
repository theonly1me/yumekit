import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fail, succeed, type Outcome } from "../../outcome.js";
import type { RenderFailure } from "../../renderFailure.js";
import { measureFileLoudness, type MixLoudness } from "../../video/loudness.js";
import { probeMedia } from "../probeMedia.js";
import { runFfmpeg } from "../runFfmpeg.js";
import {
  loudnormFilterOf,
  loudnormMeasureOf,
  type LoudnessTarget,
  type LoudnormMeasure,
} from "./loudnormFilter.js";
import {
  keptSpansOf,
  pauseCutsOf,
  silencesOf,
  type TimeSpan,
} from "./pauseCuts.js";

export { secondsAfterCuts, type TimeSpan } from "./pauseCuts.js";
export type { LoudnessTarget } from "./loudnormFilter.js";

const runFile = promisify(execFile);

export interface TightenedSpeech {
  file: string;
  cuts: TimeSpan[];
  speed: number;
  originalSeconds: number;
  seconds: number;
  loudness: MixLoudness | undefined;
}

function finishingFiltersOf(options: {
  speed: number;
  loudness: LoudnessTarget | undefined;
  measure: LoudnormMeasure | "print";
}): string {
  const { speed, loudness } = options;
  const filters = [
    ...(speed === 1 ? [] : [`atempo=${String(speed)}`]),
    ...(loudness === undefined
      ? []
      : [loudnormFilterOf({ target: loudness, measure: options.measure })]),
  ];
  return filters.length === 0 ? "anull" : filters.join(",");
}

function joinGraphOf(options: { kept: TimeSpan[]; finishing: string }): string {
  const { kept } = options;
  const labels = kept.map((...[, index]) => `[part${String(index)}]`);
  return [
    `[0:a]asplit=${String(kept.length)}${kept.map((...[, index]) => `[from${String(index)}]`).join("")}`,
    ...kept.map(
      (...[span, index]) =>
        `[from${String(index)}]atrim=start=${String(span.startSeconds)}:end=${String(span.endSeconds)},asetpts=PTS-STARTPTS${labels[index] ?? ""}`,
    ),
    `${labels.join("")}concat=n=${String(kept.length)}:v=0:a=1[joined]`,
    `[joined]${options.finishing}[tight]`,
  ].join(";");
}

async function pauseCutsOfFile(options: {
  file: string;
  durationSeconds: number;
  longestPauseSeconds: number;
  silenceDecibels: number;
}): Promise<TimeSpan[] | undefined> {
  try {
    const { stderr } = await runFile("ffmpeg", [
      ...["-hide_banner", "-nostats", "-i", options.file, "-vn"],
      "-af",
      `silencedetect=noise=${String(options.silenceDecibels)}dB:d=${String(options.longestPauseSeconds)}`,
      ...["-f", "null", "-"],
    ]);
    return pauseCutsOf({
      silences: silencesOf({
        log: stderr,
        durationSeconds: options.durationSeconds,
      }),
      longestPauseSeconds: options.longestPauseSeconds,
    });
  } catch {
    return undefined;
  }
}

export async function tightenSpeech(options: {
  file: string;
  target: string;
  longestPauseSeconds: number;
  silenceDecibels: number;
  speed: number;
  loudness: LoudnessTarget | undefined;
}): Promise<Outcome<TightenedSpeech, RenderFailure>> {
  const probed = await probeMedia({ file: options.file });
  if (!probed.ok) return probed;
  const durationSeconds = probed.value.durationSeconds ?? 0;
  const failure = {
    message: `FFmpeg cannot tighten the voice "${options.file}".`,
    hint: "Check that the file is a complete audio file with speech.",
  };
  const cuts = await pauseCutsOfFile({ ...options, durationSeconds });
  if (cuts === undefined) {
    return fail({ kind: "encode-failed", stderrTail: "", ...failure });
  }
  const kept = keptSpansOf({ cuts, durationSeconds });
  const graphOf = (measure: LoudnormMeasure | "print") =>
    joinGraphOf({
      kept,
      finishing: finishingFiltersOf({ ...options, measure }),
    });
  const measured =
    options.loudness === undefined
      ? undefined
      : await runFfmpeg({
          arguments: [
            ...["-hide_banner", "-nostats", "-i", options.file, "-vn"],
            ...["-filter_complex", graphOf("print"), "-map", "[tight]"],
            ...["-f", "null", "-"],
          ],
          target: undefined,
          ...failure,
        });
  if (measured !== undefined && !measured.ok) return measured;
  const measure =
    measured === undefined
      ? undefined
      : loudnormMeasureOf(measured.value.stderr);
  const encoded = await runFfmpeg({
    arguments: [
      ...["-v", "error", "-y", "-i", options.file, "-vn"],
      ...["-filter_complex", graphOf(measure ?? "print"), "-map", "[tight]"],
      ...["-c:a", "pcm_s16le", "-ar", "48000", options.target],
    ],
    target: options.target,
    ...failure,
  });
  if (!encoded.ok) return encoded;
  const result = await probeMedia({ file: options.target });
  if (!result.ok) return result;
  return succeed({
    file: options.target,
    cuts,
    speed: options.speed,
    originalSeconds: durationSeconds,
    seconds: result.value.durationSeconds ?? 0,
    loudness: await measureFileLoudness(options.target),
  });
}
