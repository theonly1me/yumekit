import { z } from "zod";
import {
  defaultDuration,
  defaultResolution,
  maximumDuration,
  maximumReferences,
  minimumDuration,
  modelOf,
} from "./catalog.ts";
import { encodeImages, type ImageInput } from "./imageInputs.ts";
import type { Outcome } from "./results.ts";

const pathInput = z.string().min(1);
const fileStem = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const aspectRatios = [
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "1:1",
  "21:9",
  "3:2",
  "2:3",
  "5:2",
] as const;

export const videoInput = {
  prompt: z.string().trim().min(1),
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
  reference_image_paths: z.array(pathInput).max(maximumReferences).default([]),
  width_pixels: z.number().int().positive().optional(),
  height_pixels: z.number().int().positive().optional(),
  output_directory: z.string().min(1),
  file_stem: z
    .string()
    .regex(fileStem)
    .refine((value) => !value.includes("..")),
};

type VideoInput = z.output<z.ZodObject<typeof videoInput>>;
interface InvalidInput {
  kind: "invalid-input" | "invalid-image";
  message: string;
}

interface VideoRequest {
  model: string;
  prompt: string;
  duration: number;
  resolution: string;
  generate_audio: boolean;
  aspect_ratio?: string;
  image?: ImageInput;
  last_frame?: ImageInput;
  reference_images?: ImageInput[];
}

function distanceFrom(options: { shape: string; ratio: number }): number {
  const [width = 16, height = 9] = options.shape.split(":").map(Number);
  return Math.abs(Math.log(width / height) - options.ratio);
}

function shapeOf(options: { width: number; height: number }): string {
  const ratio = Math.log(options.width / options.height);
  return aspectRatios.reduce((...[nearest, shape]) =>
    distanceFrom({ shape, ratio }) < distanceFrom({ shape: nearest, ratio })
      ? shape
      : nearest,
  );
}

function invalidInput(message: string): Outcome<never, InvalidInput> {
  return { ok: false, failure: { kind: "invalid-input", message } };
}

export async function prepareVideo(
  input: VideoInput,
): Promise<Outcome<VideoRequest, InvalidInput>> {
  const model = modelOf(input.model);
  if (model === undefined)
    return invalidInput("Choose Grok Imagine Video 1.5 or Lite.");
  const resolution = input.resolution ?? defaultResolution;
  if (!model.prices.some((price) => price.resolution === resolution)) {
    return invalidInput("Choose 480p, 720p, or 1080p for Grok Imagine.");
  }
  const {
    first_frame_path: first,
    last_frame_path: last,
    reference_image_paths: references,
  } = input;
  const usesReferences = last !== undefined || references.length > 0;
  if (usesReferences && !model.supportsReferences) {
    return invalidInput(
      "Choose Grok Imagine Video 1.5 for last frames or reference pictures.",
    );
  }
  if (usesReferences && resolution === "1080p") {
    return invalidInput(
      "Choose 480p or 720p for last frames or reference pictures.",
    );
  }
  const { width_pixels: width, height_pixels: height } = input;
  if ((width === undefined) !== (height === undefined)) {
    return invalidInput(
      "Give both width_pixels and height_pixels, or neither.",
    );
  }

  const framePaths = [first, last].filter((path) => path !== undefined);
  const encoded = await encodeImages([...framePaths, ...references]);
  if (!encoded.ok) return encoded;
  const [firstImage] = encoded.value;
  const lastImage = encoded.value[framePaths.length - 1];
  return {
    ok: true,
    value: {
      model: model.id,
      prompt: input.prompt,
      duration: input.duration_seconds,
      resolution,
      generate_audio: input.with_audio,
      ...(first !== undefined && !usesReferences
        ? {}
        : {
            aspect_ratio: shapeOf({ width: width ?? 16, height: height ?? 9 }),
          }),
      ...(first !== undefined ? { image: firstImage } : {}),
      ...(last !== undefined ? { last_frame: lastImage } : {}),
      ...(references.length > 0
        ? { reference_images: encoded.value.slice(framePaths.length) }
        : {}),
    },
  };
}
