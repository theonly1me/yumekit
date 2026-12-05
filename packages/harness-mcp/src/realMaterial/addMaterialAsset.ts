import { rm } from "node:fs/promises";
import { extname } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { ImportOrigin } from "@yumekit/project";
import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { projectFileOf } from "../media/assetFiles.js";
import { importedMediaOf } from "../media/importedMedia.js";
import { failureResult, type StructuredData } from "../results.js";

export function assetIdInUse(options: {
  context: HarnessContext;
  assetId: string;
}): CallToolResult | undefined {
  const inUse = options.context.store
    .read()
    .assets.some((asset) => asset.id === options.assetId);
  return inUse
    ? failureResult({
        kind: "id-in-use",
        message: `The asset "${options.assetId}" already exists.`,
        hint: "Choose another asset id. Call list_assets to see the ids in use.",
      })
    : undefined;
}

export async function addMaterialAsset(options: {
  context: HarnessContext;
  assetId: string;
  file: string;
  label: string;
  origin: ImportOrigin | undefined;
  line: string;
  data: StructuredData;
}): Promise<CallToolResult> {
  const { context } = options;
  const imported = await importedMediaOf({
    file: options.file,
    extension: extname(options.file).toLowerCase(),
    kind: "image",
    framesPerSecond: context.store.read().project.framesPerSecond,
  });
  if (!imported.ok) {
    await rm(options.file, { force: true });
    return failureResult(imported.failure);
  }
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: options.assetId,
          kind: "image",
          label: options.label.slice(0, 200),
          file: projectFileOf({
            projectFolder: context.store.folder,
            path: options.file,
          }),
          ...imported.value,
          source: {
            kind: "import",
            originalName: options.label.slice(0, 200),
            ...(options.origin === undefined ? {} : { origin: options.origin }),
          },
        },
      },
    ],
    line: options.line,
    data: {
      asset_id: options.assetId,
      ...(imported.value.widthPixels === undefined
        ? {}
        : {
            width_pixels: imported.value.widthPixels,
            height_pixels: imported.value.heightPixels,
          }),
      ...options.data,
    },
  });
}
