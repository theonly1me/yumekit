import { succeed, type Outcome } from "../../outcome.js";
import type { RenderFailure } from "../../renderFailure.js";
import { probeMedia } from "../probeMedia.js";
import { runFfmpeg } from "../runFfmpeg.js";
import { regionGraphOf, type HiddenRegion } from "./regionGraph.js";

export type { HiddenRegion } from "./regionGraph.js";

function inClipTime(options: {
  regions: HiddenRegion[];
  startSeconds: number;
}): HiddenRegion[] {
  const { startSeconds } = options;
  return options.regions.map((region) => ({
    ...region,
    ...(region.startSeconds === undefined
      ? {}
      : { startSeconds: region.startSeconds - startSeconds }),
    ...(region.endSeconds === undefined
      ? {}
      : { endSeconds: region.endSeconds - startSeconds }),
  }));
}

const evenSize = "crop=trunc(iw/2)*2:trunc(ih/2)*2";

export async function cutClip(options: {
  file: string;
  target: string;
  startSeconds: number;
  endSeconds: number;
  framesPerSecond: number;
  keepSound: boolean;
  regions: HiddenRegion[];
}): Promise<Outcome<{ file: string; seconds: number }, RenderFailure>> {
  const graph = regionGraphOf({
    regions: inClipTime(options),
    firstFilters: [`fps=${String(options.framesPerSecond)}`, "format=yuv444p"],
    lastFilters: [evenSize, "format=yuv420p"],
  });
  const frameCount = String(
    Math.max(
      1,
      Math.round(
        (options.endSeconds - options.startSeconds) * options.framesPerSecond,
      ),
    ),
  );
  const sound = options.keepSound
    ? ["-map", "0:a:0?", "-c:a", "aac", "-b:a", "192k", "-ar", "48000"]
    : ["-an"];
  const encoded = await runFfmpeg({
    arguments: [
      ...["-v", "error", "-y", "-ss", String(options.startSeconds)],
      ...["-t", String(options.endSeconds - options.startSeconds)],
      ...["-i", options.file, "-filter_complex", graph, "-map", "[out]"],
      ...sound,
      ...["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18"],
      ...["-r", String(options.framesPerSecond), "-frames:v", frameCount],
      ...["-movflags", "+faststart"],
      options.target,
    ],
    target: options.target,
    message: `FFmpeg cannot cut a clip from "${options.file}".`,
    hint: "Check that the file is a complete video file, and that the start is before its end.",
  });
  if (!encoded.ok) return encoded;
  const probed = await probeMedia({ file: options.target });
  if (!probed.ok) return probed;
  return succeed({
    file: options.target,
    seconds: probed.value.durationSeconds ?? 0,
  });
}

export async function hidePictureRegions(options: {
  file: string;
  target: string;
  regions: HiddenRegion[];
}): Promise<Outcome<{ file: string }, RenderFailure>> {
  const graph = regionGraphOf({
    regions: options.regions.map((region) => ({
      x: region.x,
      y: region.y,
      width: region.width,
      height: region.height,
      mode: region.mode,
    })),
    firstFilters: ["format=rgba"],
    lastFilters: ["format=rgba"],
  });
  const encoded = await runFfmpeg({
    arguments: [
      ...["-v", "error", "-y", "-i", options.file],
      ...["-filter_complex", graph, "-map", "[out]", "-frames:v", "1"],
      options.target,
    ],
    target: options.target,
    message: `FFmpeg cannot hide parts of the picture "${options.file}".`,
    hint: "Check that the file is a complete picture.",
  });
  return encoded.ok ? succeed({ file: options.target }) : encoded;
}
