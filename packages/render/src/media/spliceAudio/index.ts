import { succeed, type Outcome } from "../../outcome.js";
import type { RenderFailure } from "../../renderFailure.js";
import { probeMedia } from "../probeMedia.js";
import { runFfmpeg } from "../runFfmpeg.js";
import { meanLevelOf } from "./meanLevel.js";
import { spliceGraphOf } from "./spliceGraph.js";

export interface SplicedAudio {
  file: string;
  originalSeconds: number;
  patchSeconds: number;
  seconds: number;
  spanLevelDecibels: number | undefined;
  patchLevelDecibels: number | undefined;
  gainDecibels: number;
}

const largestGainDecibels = 24;

function gainOf(options: {
  spanLevel: number | undefined;
  patchLevel: number | undefined;
}): number {
  const { spanLevel, patchLevel } = options;
  if (spanLevel === undefined || patchLevel === undefined) return 0;
  const wanted = spanLevel - patchLevel;
  return (
    Math.round(
      Math.max(-largestGainDecibels, Math.min(largestGainDecibels, wanted)) *
        100,
    ) / 100
  );
}

export async function spliceAudio(options: {
  file: string;
  patchFile: string;
  target: string;
  startSeconds: number;
  endSeconds: number;
  fadeSeconds: number;
}): Promise<Outcome<SplicedAudio, RenderFailure>> {
  const original = await probeMedia({ file: options.file });
  if (!original.ok) return original;
  const patch = await probeMedia({ file: options.patchFile });
  if (!patch.ok) return patch;
  const originalSeconds = original.value.durationSeconds ?? 0;
  const patchSeconds = patch.value.durationSeconds ?? 0;
  const endSeconds = Math.min(options.endSeconds, originalSeconds);
  const spanLevelDecibels = await meanLevelOf({
    file: options.file,
    startSeconds: options.startSeconds,
    durationSeconds: endSeconds - options.startSeconds,
  });
  const patchLevelDecibels = await meanLevelOf({
    file: options.patchFile,
    startSeconds: 0,
    durationSeconds: patchSeconds,
  });
  const gainDecibels = gainOf({
    spanLevel: spanLevelDecibels,
    patchLevel: patchLevelDecibels,
  });
  const graph = spliceGraphOf({
    startSeconds: options.startSeconds,
    endSeconds,
    durationSeconds: originalSeconds,
    patchSeconds,
    gainDecibels,
    fadeSeconds: options.fadeSeconds,
  });
  const encoded = await runFfmpeg({
    arguments: [
      ...["-v", "error", "-y", "-i", options.file, "-i", options.patchFile],
      ...["-filter_complex", graph, "-map", "[spliced]"],
      ...["-c:a", "pcm_s16le", "-ar", "48000", options.target],
    ],
    target: options.target,
    message: `FFmpeg cannot put "${options.patchFile}" into "${options.file}".`,
    hint: "Check that both files are complete audio files.",
  });
  if (!encoded.ok) return encoded;
  const spliced = await probeMedia({ file: options.target });
  if (!spliced.ok) return spliced;
  return succeed({
    file: options.target,
    originalSeconds,
    patchSeconds,
    seconds: spliced.value.durationSeconds ?? 0,
    spanLevelDecibels,
    patchLevelDecibels,
    gainDecibels,
  });
}
