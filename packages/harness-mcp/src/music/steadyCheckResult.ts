import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { MusicCurve } from "@yumekit/render";
import { successResult } from "../results.js";
import { steadyFitOf } from "./steadyFit.js";

export function steadyCheckResult(options: {
  assetId: string;
  curve: MusicCurve;
  videoSeconds: number;
}): CallToolResult {
  const { curve } = options;
  const videoSeconds =
    options.videoSeconds > 0 ? options.videoSeconds : curve.lengthSeconds;
  const fit = steadyFitOf({ curve, videoSeconds });
  const hits = curve.hits
    .filter(
      (hit) => hit >= fit.startSeconds && hit < fit.startSeconds + videoSeconds,
    )
    .map((hit) => Math.round((hit - fit.startSeconds) * 100) / 100);
  const hitLine =
    hits.length === 0
      ? "It has no clear hits."
      : `Its hits from that start, in video seconds: ${hits.map((hit) => `${String(hit)}s`).join(", ")}. A cut can land on one.`;
  return successResult({
    line: `The project has no story plan, so "${options.assetId}" is checked as music under a voice: the start whose level stays most even over the ${String(Math.round(videoSeconds * 100) / 100)}s of the video. From ${String(fit.startSeconds)}s of the track, the level moves ${String(fit.swingDecibels)} dB (evenness ${String(fit.fit)} of 1). ${fit.warnings.length === 0 ? "No warnings." : fit.warnings.join(" ")}\n${hitLine}\nThe check is not stored, because the Music view lists the checks of a story plan. Place the track with replace_music, asset_id, and start_seconds.`,
    data: {
      asset_id: options.assetId,
      map: "steady",
      start_seconds: fit.startSeconds,
      fit: fit.fit,
      swing_decibels: fit.swingDecibels,
      quietest_seconds: fit.quietestSeconds,
      loudest_seconds: fit.loudestSeconds,
      warnings: fit.warnings,
      hits_in_video_seconds: hits,
      stored: false,
    },
  });
}
