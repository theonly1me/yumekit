import { randomUUID } from "node:crypto";
import type { AudioClip } from "@yumekit/project";
import { z } from "zod";
import { durationInput, frameInput, idInput } from "../inputs.js";

function fadeInput(description: string) {
  return frameInput(description).optional();
}

function fadesOf(options: {
  fadeInFrames: number | undefined;
  fadeOutFrames: number | undefined;
}) {
  return {
    ...(options.fadeInFrames ? { fadeInFrames: options.fadeInFrames } : {}),
    ...(options.fadeOutFrames ? { fadeOutFrames: options.fadeOutFrames } : {}),
  };
}

const clipIdInput = idInput(
  "The id of the clip, unique in the timeline. Optional: a random id is made when it is missing.",
).optional();

export const wireAudioClip = z.strictObject({
  id: clipIdInput,
  asset_id: idInput("The audio asset that the clip plays."),
  start_frame: frameInput("The frame of the output where the sound starts."),
  duration_frames: durationInput(
    "The length of the clip. It must not read past the end of the asset.",
  ),
  asset_start_frame: frameInput(
    "The frame of the asset that plays first. Default 0.",
  ).optional(),
  gain_decibels: z
    .number()
    .optional()
    .describe(
      "Volume change in decibels. Default 0. Use -12 for music under a voice.",
    ),
  fade_in_frames: fadeInput(
    "The sound rises from silence over these first frames of the clip. Default 0.",
  ),
  fade_out_frames: fadeInput(
    "The sound falls to silence over these last frames of the clip. Default 0.",
  ),
});

export type WireAudioClip = z.infer<typeof wireAudioClip>;

export function audioClipOf(clip: WireAudioClip) {
  return {
    id: clip.id ?? randomUUID(),
    assetId: clip.asset_id,
    startFrame: clip.start_frame,
    durationFrames: clip.duration_frames,
    assetStartFrame: clip.asset_start_frame ?? 0,
    gainDecibels: clip.gain_decibels ?? 0,
    ...fadesOf({
      fadeInFrames: clip.fade_in_frames,
      fadeOutFrames: clip.fade_out_frames,
    }),
  };
}

export function wireAudioClipOf(clip: AudioClip) {
  return {
    id: clip.id,
    asset_id: clip.assetId,
    start_frame: clip.startFrame,
    duration_frames: clip.durationFrames,
    asset_start_frame: clip.assetStartFrame,
    gain_decibels: clip.gainDecibels,
    ...(clip.fadeInFrames === undefined
      ? {}
      : { fade_in_frames: clip.fadeInFrames }),
    ...(clip.fadeOutFrames === undefined
      ? {}
      : { fade_out_frames: clip.fadeOutFrames }),
  };
}
