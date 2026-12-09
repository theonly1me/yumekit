import { z } from "zod";
import { idInput } from "../../inputs.js";

const hideRegionInput = z.strictObject({
  x: z.int().min(0).describe("The left edge, in pixels of the source."),
  y: z.int().min(0).describe("The top edge, in pixels of the source."),
  width: z.int().min(2).describe("The width, in pixels of the source."),
  height: z.int().min(2).describe("The height, in pixels of the source."),
  mode: z
    .enum(["blur", "black"])
    .describe(
      "blur: a strong pixelate and blur, for a face. black: a solid black box, for text that must never show.",
    ),
  start_seconds: z
    .number()
    .min(0)
    .optional()
    .describe(
      "Only for a video: hide from this time of the source. Default: from the start of the clip.",
    ),
  end_seconds: z
    .number()
    .min(0)
    .optional()
    .describe(
      "Only for a video: hide until this time of the source. Default: to the end of the clip.",
    ),
});

export const cutClipInput = {
  asset_id: idInput(
    "The id of the video or picture asset to cut or to make safe.",
  ),
  new_asset_id: idInput(
    "The id of the new asset. Default: the asset id followed by -cut for a video, or -safe for a picture.",
  ).optional(),
  start_seconds: z
    .number()
    .min(0)
    .optional()
    .describe(
      "Only for a video, and needed for one: the start of the clip in the source, in seconds.",
    ),
  end_seconds: z
    .number()
    .min(0)
    .optional()
    .describe(
      "Only for a video, and needed for one: the end of the clip in the source, in seconds.",
    ),
  keep_sound: z
    .boolean()
    .optional()
    .describe("Only for a video. Default false: the clip has no sound."),
  hide_regions: z
    .array(hideRegionInput)
    .max(20)
    .optional()
    .describe(
      "Rectangles to hide, in pixels of the source. A part of a rectangle outside the picture is left out. Needed for a picture.",
    ),
};

export type CutClipInput = z.infer<z.ZodObject<typeof cutClipInput>>;

export type HideRegionInput = z.infer<typeof hideRegionInput>;
