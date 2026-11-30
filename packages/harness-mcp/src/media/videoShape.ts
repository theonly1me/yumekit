import { type Output, sameAspectRatio } from "@yumekit/project";
import type { HarnessFailure, Outcome } from "../results.js";
import type { GenerateAssetInput } from "./generateAssetInput.js";

export function withVideoShape(options: {
  request: GenerateAssetInput;
  outputs: Output[];
}): Outcome<GenerateAssetInput, HarnessFailure> {
  const { request, outputs } = options;
  if (request.capability !== "video") return { ok: true, value: request };
  const [first] = outputs;
  let { width_pixels: width, height_pixels: height } = request.input;
  if (
    first !== undefined &&
    outputs.every((output) => sameAspectRatio({ first, second: output }))
  ) {
    if (width === undefined && height === undefined) {
      width = first.widthPixels;
      height = first.heightPixels;
    } else if (width === undefined && typeof height === "number") {
      width = (height * first.widthPixels) / first.heightPixels;
    } else if (height === undefined && typeof width === "number") {
      height = (width * first.heightPixels) / first.widthPixels;
    }
  }
  if (
    typeof width === "number" &&
    Number.isSafeInteger(width) &&
    width > 0 &&
    typeof height === "number" &&
    Number.isSafeInteger(height) &&
    height > 0
  ) {
    const shape = { widthPixels: width, heightPixels: height };
    if (
      outputs.some((output) =>
        sameAspectRatio({ first: output, second: shape }),
      )
    ) {
      return {
        ok: true,
        value: {
          ...request,
          input: {
            ...request.input,
            width_pixels: width,
            height_pixels: height,
          },
        },
      };
    }
  }
  return {
    ok: false,
    failure: {
      kind: "video-shape-required",
      message:
        "Give the width and height of a project output, or another resolution with the same aspect ratio.",
      hint: `Give input.width_pixels and input.height_pixels. Project outputs: ${outputs.map((output) => `${output.id} (${String(output.widthPixels)} by ${String(output.heightPixels)})`).join(", ") || "none"}.`,
    },
  };
}
