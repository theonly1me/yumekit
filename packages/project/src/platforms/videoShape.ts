import type { Asset } from "../format/asset.js";

interface Size {
  widthPixels: number;
  heightPixels: number;
}

export function sameAspectRatio(options: {
  first: Size;
  second: Size;
}): boolean {
  const { first, second } = options;
  return (
    first.widthPixels * second.heightPixels ===
    second.widthPixels * first.heightPixels
  );
}

export function generatedClipShapeFailure(options: {
  asset: Pick<Asset, "id" | "kind" | "source" | "widthPixels" | "heightPixels">;
  target: Size;
}) {
  const { asset, target } = options;
  if (asset.kind !== "video" || asset.source.kind !== "tool") return undefined;
  const { widthPixels, heightPixels } = asset;
  if (
    widthPixels !== undefined &&
    heightPixels !== undefined &&
    sameAspectRatio({ first: { widthPixels, heightPixels }, second: target })
  )
    return undefined;
  const size =
    widthPixels === undefined || heightPixels === undefined
      ? "has no measured size"
      : `measures ${String(widthPixels)} by ${String(heightPixels)}`;
  const targetSize = `${String(target.widthPixels)} by ${String(target.heightPixels)}`;
  return {
    kind: "video-aspect-ratio-mismatch" as const,
    message: `Generated clip "${asset.id}" ${size}. Remake this shot for the ${targetSize} output.`,
    hint: `Use a model that can generate the target aspect ratio. Request width_pixels ${String(target.widthPixels)} and height_pixels ${String(target.heightPixels)}. If the model follows its start picture, make that picture in the target shape first.`,
  };
}
