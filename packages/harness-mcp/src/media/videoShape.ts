import { type Output, sameAspectRatio } from "@yumekit/project";
import type { HarnessFailure, Outcome } from "../results.js";
import type { GenerateAssetInput } from "./generateAssetInput.js";

export function withVideoShape(options: {
  request: GenerateAssetInput;
  outputs: Output[];
}): Outcome<GenerateAssetInput, HarnessFailure> {
  const { request, outputs } = options;
  const { width_pixels: width, height_pixels: height } = request.input;
  if (request.capability !== "video") return { ok: true, value: request };
  if (
    typeof width === "number" &&
    Number.isSafeInteger(width) &&
    width > 0 &&
    typeof height === "number" &&
    Number.isSafeInteger(height) &&
    height > 0 &&
    outputs.some((output) =>
      sameAspectRatio({
        first: output,
        second: { widthPixels: width, heightPixels: height },
      }),
    )
  ) {
    return { ok: true, value: request };
  }
  const [first] = outputs;
  if (
    width === undefined &&
    height === undefined &&
    first !== undefined &&
    outputs.every((output) => sameAspectRatio({ first, second: output }))
  ) {
    return {
      ok: true,
      value: {
        ...request,
        input: {
          ...request.input,
          width_pixels: first.widthPixels,
          height_pixels: first.heightPixels,
        },
      },
    };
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
