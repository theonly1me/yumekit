import {
  type Asset,
  type Output,
  generatedClipShapeFailure,
} from "@yumekit/project";
import { join } from "node:path";
import { probeMedia } from "@yumekit/render";
import { renderFailureOf } from "../output/renderFailures.js";

export async function placementShapeFailure(options: {
  asset: Asset;
  target: Output;
  folder: string;
}) {
  const { asset, target } = options;
  if (
    asset.kind !== "video" ||
    asset.source.kind !== "tool" ||
    (asset.widthPixels !== undefined && asset.heightPixels !== undefined)
  )
    return generatedClipShapeFailure({ asset, target });
  const actual = await probeMedia({ file: join(options.folder, asset.file) });
  return actual.ok
    ? generatedClipShapeFailure({
        asset: { ...asset, ...actual.value, kind: asset.kind },
        target,
      })
    : renderFailureOf(actual.failure);
}
