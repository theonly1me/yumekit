import { z } from "zod";
import { assetSchema } from "../format/asset.js";
import {
  chapterParagraphsSchema,
  shotColors,
  shotLights,
  shotNameSchema,
} from "../format/storyPlan.js";
import { frameCountSchema, idSchema } from "../format/values.js";

export const boardEditSchemas = [
  z.strictObject({
    kind: z.literal("setChapterText"),
    chapterId: idSchema,
    paragraphs: chapterParagraphsSchema,
  }),
  z.strictObject({
    kind: z.literal("renameShot"),
    shotId: idSchema,
    name: shotNameSchema,
  }),
  z.strictObject({
    kind: z.literal("setShotLook"),
    shotId: idSchema,
    light: z.enum(shotLights).nullable().exactOptional(),
    color: z.enum(shotColors).nullable().exactOptional(),
  }),
  z.strictObject({
    kind: z.literal("setShotLock"),
    shotId: idSchema,
    locked: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal("setAssetLabel"),
    assetId: idSchema,
    label: assetSchema.shape.label.unwrap().trim().min(1),
  }),
  z.strictObject({
    kind: z.literal("setAssetDiscarded"),
    assetId: idSchema,
    discarded: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal("splitClip"),
    outputId: idSchema,
    clipId: idSchema,
    atFrame: frameCountSchema,
    newClipId: idSchema,
  }),
] as const;
