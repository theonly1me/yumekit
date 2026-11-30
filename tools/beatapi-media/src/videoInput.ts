import { z } from "zod";
import { resolutionsOf, videoModelOf } from "./models/index.ts";
import { veoQualities } from "./models/types.ts";
import type { Outcome } from "./results.ts";
import {
  aspectRatioOf,
  referenceLimit,
  supportedDuration,
} from "./videoFields.ts";

const pathInput = z.string().min(1);
const fileStem = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

export const videoInput = {
  prompt: z.string().trim().min(1),
  duration_seconds: z.number().int().min(1).max(30).optional(),
  model: z.string().optional(),
  resolution: z.string().optional(),
  quality: z.enum(veoQualities).optional(),
  with_audio: z.boolean().optional(),
  first_frame_path: pathInput.optional(),
  last_frame_path: pathInput.optional(),
  reference_image_paths: z.array(pathInput).default([]),
  width_pixels: z.number().int().positive().optional(),
  height_pixels: z.number().int().positive().optional(),
  output_directory: z.string().min(1),
  file_stem: z
    .string()
    .regex(fileStem)
    .refine((value) => !value.includes("..")),
};

interface InvalidInput {
  kind: "invalid-input";
  message: string;
}

type VideoInput = z.output<z.ZodObject<typeof videoInput>>;

interface VideoPlan {
  body: {
    model: string;
    prompt: string;
    duration?: number;
    generate_audio?: boolean;
    sound?: boolean;
    quality?: string;
    resolution: string;
    aspect_ratio?: string;
  };
  frames: string[];
  references: string[];
  outputDirectory: string;
  fileStem: string;
}

function invalidInput(message: string): Outcome<never, InvalidInput> {
  return { ok: false, failure: { kind: "invalid-input", message } };
}

export function planVideo(input: VideoInput): Outcome<VideoPlan, InvalidInput> {
  const model = videoModelOf(input.model);
  if (model === undefined)
    return invalidInput("Choose a model from the BeatAPI video catalog.");
  const maximumPromptLength = model.maximumPromptLength ?? 5000;
  if (Array.from(input.prompt).length > maximumPromptLength)
    return invalidInput(
      `Use up to ${String(maximumPromptLength)} characters for ${model.label}.`,
    );

  const resolution = input.resolution ?? model.defaultResolution;
  const resolutions = resolutionsOf(model);
  if (!resolutions.includes(resolution))
    return invalidInput(
      `Choose a resolution for ${model.label}: ${resolutions.join(", ")}.`,
    );

  const limits = supportedDuration({ model, resolution });
  const duration = input.duration_seconds ?? limits.default;
  const fixedLength = limits.minimum === limits.maximum;
  if (duration < limits.minimum || duration > limits.maximum) {
    const seconds = fixedLength
      ? String(limits.default)
      : `${String(limits.minimum)} to ${String(limits.maximum)}`;
    return invalidInput(
      `Choose ${seconds} seconds for ${model.label} at ${resolution}.`,
    );
  }

  if (input.last_frame_path !== undefined) {
    if (model.firstFrameOnly)
      return invalidInput(`${model.label} accepts a first frame only.`);
    if (input.first_frame_path === undefined)
      return invalidInput("last_frame_path needs first_frame_path.");
  }
  const frames = [input.first_frame_path, input.last_frame_path].filter(
    (entry) => entry !== undefined,
  );
  const references = input.reference_image_paths;
  if (frames.length > 0 && references.length > 0)
    return invalidInput(
      "Choose frame pictures or reference pictures for one BeatAPI clip.",
    );
  const maximumReferences = referenceLimit({ model, resolution });
  if (references.length > maximumReferences) {
    const pictures =
      maximumReferences === 1 ? "reference picture" : "reference pictures";
    const message =
      maximumReferences === 0
        ? `${model.label} does not take reference pictures at ${resolution}.`
        : `${model.label} accepts up to ${String(maximumReferences)} ${pictures} at ${resolution}.`;
    return invalidInput(message);
  }

  const quality =
    model.pricing.unit === "call"
      ? (input.quality ?? model.pricing.defaultQuality)
      : undefined;
  if (quality === undefined && input.quality !== undefined)
    return invalidInput("The quality setting is only for Veo 3.1.");
  if (quality === "quality" && references.length > 0)
    return invalidInput(
      "Choose Fast or Lite for Veo 3.1 with reference pictures.",
    );
  if (model.audioField === undefined && input.with_audio === false)
    return invalidInput(
      `${model.label} has no sound switch. Remove with_audio and mute the clip in the timeline if needed.`,
    );

  const { width_pixels: width, height_pixels: height } = input;
  if ((width === undefined) !== (height === undefined))
    return invalidInput(
      "Give both width_pixels and height_pixels, or neither.",
    );
  const aspectRatio = aspectRatioOf({
    model,
    hasFrames: frames.length > 0,
    ...(width === undefined || height === undefined ? {} : { width, height }),
  });

  return {
    ok: true,
    value: {
      body: {
        model: model.id,
        prompt: input.prompt,
        resolution,
        ...(fixedLength ? {} : { duration }),
        ...(quality === undefined ? {} : { quality }),
        ...(model.audioField === undefined
          ? {}
          : { [model.audioField]: input.with_audio ?? true }),
        ...(aspectRatio === undefined ? {} : { aspect_ratio: aspectRatio }),
      },
      frames,
      references,
      outputDirectory: input.output_directory,
      fileStem: input.file_stem,
    },
  };
}
