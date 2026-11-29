import { z } from "zod";
import {
  defaultDuration,
  maximumDuration,
  minimumDuration,
  videoModelOf,
} from "./catalog.ts";
import type { Outcome } from "./results.ts";

const pathInput = z.string().min(1);
const fileStem = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const aspectRatios = ["16:9", "9:16", "4:3", "3:4", "1:1", "21:9"] as const;

export const videoInput = {
  prompt: z
    .string()
    .trim()
    .min(1)
    .refine((value) => Array.from(value).length <= 5000),
  duration_seconds: z
    .number()
    .int()
    .min(minimumDuration)
    .max(maximumDuration)
    .default(defaultDuration),
  model: z.string().optional(),
  resolution: z.string().optional(),
  with_audio: z.boolean().default(true),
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
    duration: number;
    generate_audio: boolean;
    resolution: string;
    aspect_ratio?: string;
  };
  frames: string[];
  references: string[];
  outputDirectory: string;
  fileStem: string;
}

function ratioOf(shape: string): number {
  const [width = 16, height = 9] = shape.split(":").map(Number);
  return width / height;
}

function nearestAspectRatio(options: {
  width: number;
  height: number;
}): string {
  const ratio = Math.log(options.width / options.height);
  const distance = (shape: string) =>
    Math.abs(Math.log(ratioOf(shape)) - ratio);
  return aspectRatios.reduce((...[nearest, shape]) =>
    distance(shape) < distance(nearest) ? shape : nearest,
  );
}

function invalidInput(message: string): Outcome<never, InvalidInput> {
  return { ok: false, failure: { kind: "invalid-input", message } };
}

export function planVideo(input: VideoInput): Outcome<VideoPlan, InvalidInput> {
  const model = videoModelOf(input.model);
  if (model === undefined)
    return invalidInput("Choose seedance-2.5 or magi-2 for BeatAPI.");
  const resolution = input.resolution ?? model.defaultResolution;
  if (!model.prices.some((price) => price.resolution === resolution)) {
    const resolutions = model.prices
      .map((price) => price.resolution)
      .join(", ");
    return invalidInput(
      `Choose a resolution for ${model.label}: ${resolutions}.`,
    );
  }
  if (
    input.last_frame_path !== undefined &&
    input.first_frame_path === undefined
  ) {
    return invalidInput("last_frame_path needs first_frame_path.");
  }
  const frames = [input.first_frame_path, input.last_frame_path].filter(
    (entry) => entry !== undefined,
  );
  const references = input.reference_image_paths;
  if (frames.length > 0 && references.length > 0) {
    return invalidInput(
      "Choose frame pictures or reference pictures for one BeatAPI clip.",
    );
  }
  if (references.length > model.maximumReferences) {
    return invalidInput(
      `${model.label} supports up to ${String(model.maximumReferences)} reference pictures.`,
    );
  }
  const { width_pixels: width, height_pixels: height } = input;
  if ((width === undefined) !== (height === undefined)) {
    return invalidInput(
      "Give both width_pixels and height_pixels, or neither.",
    );
  }
  return {
    ok: true,
    value: {
      body: {
        model: model.id,
        prompt: input.prompt,
        duration: input.duration_seconds,
        generate_audio: input.with_audio,
        resolution,
        ...(frames.length > 0
          ? {}
          : {
              aspect_ratio: nearestAspectRatio({
                width: width ?? 16,
                height: height ?? 9,
              }),
            }),
      },
      frames,
      references,
      outputDirectory: input.output_directory,
      fileStem: input.file_stem,
    },
  };
}
