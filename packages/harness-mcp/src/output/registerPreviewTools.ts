import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { RenderScale } from "@yumekit/render";
import { z } from "zod";
import type { HarnessContext } from "../context.js";
import { frameInput, idInput, scaleInput } from "../inputs.js";
import { failureResult } from "../results.js";
import {
  atSecondsInput,
  largestPictureCount,
  pickedFramesOf,
  rangeInput,
  type RangeInput,
} from "./previewTimes.js";
import { renderFailureOf } from "./renderFailures.js";

const defaultPreviewScale = 0.25;

async function previewResult(options: {
  context: HarnessContext;
  outputId: string;
  frames: number[];
  scale: RenderScale;
}): Promise<CallToolResult> {
  const { context, outputId, frames, scale } = options;
  const images: { type: "image"; data: string; mimeType: string }[] = [];
  const pictures: {
    frame: number;
    width_pixels: number;
    height_pixels: number;
  }[] = [];
  const rendered = await context.pictures.renderFrames({
    outputId,
    frames,
    scale,
  });
  if (!rendered.ok) return failureResult(renderFailureOf(rendered.failure));
  rendered.value.forEach((...[picture, index]) => {
    images.push({
      type: "image",
      data: Buffer.from(picture.png).toString("base64"),
      mimeType: "image/png",
    });
    pictures.push({
      frame: frames[index] ?? 0,
      width_pixels: picture.widthPixels,
      height_pixels: picture.heightPixels,
    });
  });
  return {
    content: [
      {
        type: "text",
        text: `Frames ${frames.join(", ")} of "${outputId}" at scale ${String(scale)}, in this order.`,
      },
      ...images,
    ],
    structuredContent: { output_id: outputId, scale, pictures },
  };
}

export function registerPreviewTools(context: HarnessContext): void {
  context.tools.add({
    name: "preview_frame",
    description:
      "Draw one frame of an output and return it as a PNG image. Use it after each scene to check layout, text that does not fit, and missing images. Default scale 0.25.",
    inputSchema: {
      output_id: idInput("The id of the output."),
      frame: frameInput(
        "The frame of the output, from 0 to length_frames - 1 (see get_project).",
      ),
      scale: scaleInput,
    },
    annotations: { readOnlyHint: true },
    run: ({ input: { output_id, frame, scale } }) =>
      previewResult({
        context,
        outputId: output_id,
        frames: [frame],
        scale: scale ?? defaultPreviewScale,
      }),
  });
  context.tools.add({
    name: "preview_frames",
    description: `Draw up to ${String(largestPictureCount)} frames of an output and return one PNG image for each, in the order given. Give frames, at_seconds, or range: range draws evenly spaced frames of any part of the video, for example a cut and the second after it. Use it before each render. Default scale 0.25. For more than ${String(largestPictureCount)} times, use contact_sheet, which puts up to 60 on one picture.`,
    inputSchema: {
      output_id: idInput("The id of the output."),
      frames: z
        .array(frameInput("A frame of the output."))
        .min(1)
        .max(largestPictureCount)
        .optional()
        .describe(
          `1 to ${String(largestPictureCount)} frames of the output, each from 0 to length_frames - 1.`,
        ),
      at_seconds: atSecondsInput.describe(
        `1 to ${String(largestPictureCount)} times of the output in seconds.`,
      ),
      range: rangeInput.describe(
        "A part of the output: from_seconds, to_seconds, and count.",
      ),
      scale: scaleInput,
    },
    annotations: { readOnlyHint: true },
    run: ({ input: { output_id, frames, at_seconds, range, scale } }) =>
      pickedPreviewResult({
        context,
        outputId: output_id,
        frames,
        atSeconds: at_seconds,
        range,
        scale: scale ?? defaultPreviewScale,
      }),
  });
}

function pickedPreviewResult(options: {
  context: HarnessContext;
  outputId: string;
  frames: number[] | undefined;
  atSeconds: number[] | undefined;
  range: RangeInput | undefined;
  scale: RenderScale;
}): Promise<CallToolResult> | CallToolResult {
  const { context, frames, atSeconds, range } = options;
  const picked = pickedFramesOf({
    atSeconds,
    range,
    framesPerSecond: context.store.read().project.framesPerSecond,
  });
  if (!picked.ok) return failureResult(picked.failure);
  if ((frames === undefined) === (picked.value === undefined)) {
    return failureResult({
      kind: "invalid-input",
      message:
        "preview_frames needs exactly one of frames, at_seconds, and range.",
      hint: "Give frames for whole frames, at_seconds for times, or range for a part of the video.",
    });
  }
  return previewResult({
    context,
    outputId: options.outputId,
    frames: frames ?? picked.value ?? [],
    scale: options.scale,
  });
}
