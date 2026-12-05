import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { cutOutSubject } from "@yumekit/render";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { findAsset } from "../lookups.js";
import { assetFilesFolder } from "../media/assetFiles.js";
import { failureResult } from "../results.js";
import { addMaterialAsset, assetIdInUse } from "./addMaterialAsset.js";
import { materialFailureOf } from "./materialFailures.js";

const cutOutInput = {
  asset_id: idInput("The id of the image asset to cut the subject out of."),
  new_asset_id: idInput("The id of the new image asset with the cut out."),
};

async function cutOut(options: {
  context: HarnessContext;
  assetId: string;
  newAssetId: string;
}): Promise<CallToolResult> {
  const { context } = options;
  const found = findAsset({
    snapshot: context.store.read(),
    assetId: options.assetId,
  });
  if (!found.ok) return failureResult(found.failure);
  const asset = found.value;
  if (asset.kind !== "image") {
    return failureResult({
      kind: "asset-not-image",
      message: `The asset "${options.assetId}" is of kind ${asset.kind}.`,
      hint: "Give the id of an image asset. For a frame of a video, make a still first.",
    });
  }
  const inUse = assetIdInUse({ context, assetId: options.newAssetId });
  if (inUse !== undefined) return inUse;
  const cut = await cutOutSubject({
    source: join(context.store.folder, asset.file),
    destination: join(
      assetFilesFolder(context.store.folder),
      `${options.newAssetId}.png`,
    ),
  });
  if (!cut.ok) return failureResult(materialFailureOf(cut.failure));
  const origin =
    asset.source.kind === "import" ? asset.source.origin : undefined;
  return addMaterialAsset({
    context,
    assetId: options.newAssetId,
    file: cut.value.file,
    label: `Cut out of ${asset.label ?? options.assetId}`,
    origin,
    line: `The subject of "${options.assetId}" is cut out as asset "${options.newAssetId}", with a clear background. Look at it in a still: check the edge of the hair and the hands.`,
    data: { from_asset_id: options.assetId },
  });
}

export function registerCutOutSubject(context: HarnessContext): void {
  context.tools.add({
    name: "cut_out_subject",
    description:
      "Cut the main subject (a person, an animal, or a thing) out of an image asset, and add it as a new PNG asset with a clear background, cropped to the subject. It keeps the source and the license of the first asset. It uses Apple Vision and works only on macOS 14 or later.",
    inputSchema: cutOutInput,
    run: ({ input }) =>
      cutOut({
        context,
        assetId: input.asset_id,
        newAssetId: input.new_asset_id,
      }),
  });
}
