import { z } from "zod";
import { assetSchema, wordTimingsSchema } from "../format/asset.js";
import { assetMarksSchema } from "../format/assetMarks.js";
import { importOriginSchema } from "../format/importOrigin.js";
import { bibleSchema } from "../format/bible.js";
import {
  checkModeSchema,
  outputSchema,
  platformIdSchema,
  projectSchema,
  videoStyleSchema,
} from "../format/project.js";
import { projectFontSchema, sharedCodeNameSchema } from "../format/fonts.js";
import { lookColorsSchema, lookSchema } from "../format/look.js";
import { sceneSchema } from "../format/scene.js";
import { boardEditSchemas } from "./boardEditSchemas.js";
import { takeEditSchemas } from "./takeEdits.js";
import {
  audioClipSchema,
  clipCropSchema,
  sceneClipSchema,
  sceneTransitionSchema,
  timelineSchema,
} from "../format/timeline.js";
import {
  durationFramesSchema,
  frameCountSchema,
  idSchema,
} from "../format/values.js";

export const assetInputSchema = assetSchema.omit({
  contentHash: true,
  hasWords: true,
});

export const clipChangesSchema = z.strictObject({
  startFrame: frameCountSchema.exactOptional(),
  durationFrames: durationFramesSchema.exactOptional(),
  sceneStartFrame: frameCountSchema.exactOptional(),
  assetStartFrame: frameCountSchema.exactOptional(),
  gainDecibels: z.number().exactOptional(),
  fadeInFrames: frameCountSchema.exactOptional(),
  fadeOutFrames: frameCountSchema.exactOptional(),
  sceneId: idSchema.exactOptional(),
  assetId: idSchema.exactOptional(),
  transition: z
    .union([sceneTransitionSchema, z.strictObject({ kind: z.literal("cut") })])
    .exactOptional(),
  crop: clipCropSchema.nullable().exactOptional(),
});

export const editSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("setProjectName"), name: z.string() }),
  z.strictObject({ kind: z.literal("addOutput"), output: outputSchema }),
  z.strictObject({ kind: z.literal("removeOutput"), outputId: idSchema }),
  z.strictObject({
    kind: z.literal("setOutputPlatforms"),
    outputId: idSchema,
    platforms: z.array(platformIdSchema),
  }),
  z.strictObject({
    kind: z.literal("setVideoStyle"),
    videoStyle: videoStyleSchema,
  }),
  z.strictObject({
    kind: z.literal("setChecks"),
    checks: checkModeSchema,
  }),
  z.strictObject({
    kind: z.literal("setLook"),
    look: lookSchema,
    calm: z.boolean().exactOptional(),
    colors: lookColorsSchema.nullable().exactOptional(),
    font: projectFontSchema.shape.family.nullable().exactOptional(),
  }),
  z.strictObject({
    kind: z.literal("setTempo"),
    tempo: projectSchema.shape.tempo,
  }),
  z.strictObject({
    kind: z.literal("setFonts"),
    fonts: z.array(projectFontSchema),
  }),
  z.strictObject({
    kind: z.literal("setFrame"),
    name: sharedCodeNameSchema.exactOptional(),
  }),
  z.strictObject({
    kind: z.literal("putSharedCode"),
    name: sharedCodeNameSchema,
    code: z.string(),
  }),
  z.strictObject({ kind: z.literal("setScript"), script: z.string() }),
  z.strictObject({ kind: z.literal("setBible"), bible: bibleSchema }),
  z.strictObject({
    kind: z.literal("putScene"),
    scene: sceneSchema,
    code: z.string().exactOptional(),
  }),
  z.strictObject({ kind: z.literal("removeScene"), sceneId: idSchema }),
  z.strictObject({
    kind: z.literal("addAsset"),
    asset: assetInputSchema,
    words: wordTimingsSchema.exactOptional(),
  }),
  z.strictObject({
    kind: z.literal("setAssetWords"),
    assetId: idSchema,
    words: wordTimingsSchema,
  }),
  z.strictObject({
    kind: z.literal("setAssetMarks"),
    assetId: idSchema,
    marks: assetMarksSchema,
  }),
  z.strictObject({
    kind: z.literal("setAssetOrigin"),
    assetId: idSchema,
    origin: importOriginSchema,
  }),
  z.strictObject({ kind: z.literal("removeAsset"), assetId: idSchema }),
  z.strictObject({ kind: z.literal("setTimeline"), timeline: timelineSchema }),
  z.strictObject({
    kind: z.literal("addClip"),
    outputId: idSchema,
    trackId: idSchema,
    clip: z.union([sceneClipSchema, audioClipSchema]),
  }),
  z.strictObject({
    kind: z.literal("updateClip"),
    outputId: idSchema,
    clipId: idSchema,
    changes: clipChangesSchema,
  }),
  z.strictObject({
    kind: z.literal("removeClip"),
    outputId: idSchema,
    clipId: idSchema,
  }),
  z.strictObject({
    kind: z.literal("copyTimeline"),
    fromOutputId: idSchema,
    toOutputId: idSchema,
  }),
  ...takeEditSchemas,
  ...boardEditSchemas,
]);

export type Edit = z.infer<typeof editSchema>;

export type EditOfKind<Kind extends Edit["kind"]> = Extract<
  Edit,
  { kind: Kind }
>;

export type ClipChanges = z.infer<typeof clipChangesSchema>;
