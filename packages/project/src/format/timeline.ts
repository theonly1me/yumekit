import { z } from "zod";
import { duckingLimits } from "./ducking.js";
import { durationFramesSchema, frameCountSchema, idSchema } from "./values.js";

export const trackRoles = ["overlay", "captions"] as const;

export type TrackRole = (typeof trackRoles)[number];

export const transitionKinds = ["fade", "slide", "wipe", "zoom"] as const;

export const makers = ["person", "ai"] as const;

export const madeBySchema = z.enum(makers);

export const sceneTransitionSchema = z.strictObject({
  kind: z.enum(transitionKinds),
  durationFrames: durationFramesSchema,
  madeBy: madeBySchema.exactOptional(),
});

export const clipCropSchema = z.strictObject({
  centerX: z.number().min(0).max(1),
  centerY: z.number().min(0).max(1),
  zoom: z.number().min(1).max(4),
});

export const sceneClipSchema = z.strictObject({
  id: idSchema,
  sceneId: idSchema,
  startFrame: frameCountSchema,
  durationFrames: durationFramesSchema,
  sceneStartFrame: frameCountSchema,
  transition: sceneTransitionSchema.exactOptional(),
  crop: clipCropSchema.exactOptional(),
  madeBy: madeBySchema.exactOptional(),
});

function limitedNumber(limits: { min: number; max: number }) {
  return z.number().min(limits.min).max(limits.max).exactOptional();
}

const duckingSchema = z.strictObject({
  depthDecibels: limitedNumber(duckingLimits.depthDecibels),
  thresholdDecibels: limitedNumber(duckingLimits.thresholdDecibels),
  attackMilliseconds: limitedNumber(duckingLimits.attackMilliseconds),
  releaseMilliseconds: limitedNumber(duckingLimits.releaseMilliseconds),
});

export const audioClipSchema = z.strictObject({
  id: idSchema,
  assetId: idSchema,
  startFrame: frameCountSchema,
  durationFrames: durationFramesSchema,
  assetStartFrame: frameCountSchema,
  gainDecibels: z.number(),
  fadeInFrames: frameCountSchema.exactOptional(),
  fadeOutFrames: frameCountSchema.exactOptional(),
  madeBy: madeBySchema.exactOptional(),
});

export const trackSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    id: idSchema,
    kind: z.literal("scene"),
    clips: z.array(sceneClipSchema),
    off: z.boolean().exactOptional(),
    role: z.enum(trackRoles).exactOptional(),
    madeBy: madeBySchema.exactOptional(),
  }),
  z.strictObject({
    id: idSchema,
    kind: z.literal("audio"),
    clips: z.array(audioClipSchema),
    off: z.boolean().exactOptional(),
    duckUnder: idSchema.exactOptional(),
    ducking: duckingSchema.exactOptional(),
    madeBy: madeBySchema.exactOptional(),
  }),
]);

export const timelineSchema = z.strictObject({
  outputId: idSchema,
  tracks: z.array(trackSchema),
});

export type MadeBy = z.infer<typeof madeBySchema>;
export type SceneTransition = z.infer<typeof sceneTransitionSchema>;
export type TransitionKind = SceneTransition["kind"];
export type SceneClip = z.infer<typeof sceneClipSchema>;
export type ClipCrop = z.infer<typeof clipCropSchema>;
export type AudioClip = z.infer<typeof audioClipSchema>;
export type Ducking = z.infer<typeof duckingSchema>;
export type Track = z.infer<typeof trackSchema>;
export type Timeline = z.infer<typeof timelineSchema>;
