import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { Asset } from "@yumekit/project";
import { applyEditsResult } from "../../applyEditsResult.js";
import type { HarnessContext } from "../../context.js";
import { findAsset } from "../../lookups.js";
import { assetIdInUse } from "../../realMaterial/addMaterialAsset.js";
import { failureResult, type StructuredData } from "../../results.js";
import { projectFileOf } from "../assetFiles.js";
import { importedMediaOf } from "../importedMedia.js";
import { sourceWithoutCostOf } from "../tightenVoice/tightenedWords.js";
import { cutClipInput, type CutClipInput } from "./cutClipInput.js";
import { cutVideoAsset, hidePictureAsset, type MadeCut } from "./makeCut.js";

async function addCutAsset(options: {
  context: HarnessContext;
  from: Asset;
  newAssetId: string;
  made: MadeCut;
}): Promise<CallToolResult> {
  const { context, from, newAssetId, made } = options;
  const kind = from.kind === "video" ? "video" : "image";
  const imported = await importedMediaOf({
    file: made.file,
    extension: kind === "video" ? ".mp4" : ".png",
    kind,
    framesPerSecond: context.store.read().project.framesPerSecond,
  });
  if (!imported.ok) {
    await rm(made.file, { force: true });
    return failureResult(imported.failure);
  }
  const data: StructuredData = {
    asset_id: newAssetId,
    from_asset_id: from.id,
    kind,
    hidden_region_count: made.regionCount,
    ...made.data,
    ...(imported.value.durationFrames === undefined
      ? {}
      : { duration_frames: imported.value.durationFrames }),
  };
  return applyEditsResult({
    store: context.store,
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: newAssetId,
          kind,
          label: `${from.label ?? from.id}, ${made.labelPart}`.slice(0, 200),
          file: projectFileOf({
            projectFolder: context.store.folder,
            path: made.file,
          }),
          ...imported.value,
          source: sourceWithoutCostOf(from.source),
        },
      },
    ],
    line: made.line,
    data,
  });
}

async function cutClip(options: {
  context: HarnessContext;
  input: CutClipInput;
}): Promise<CallToolResult> {
  const { context, input } = options;
  const found = findAsset({
    snapshot: context.store.read(),
    assetId: input.asset_id,
  });
  if (!found.ok) return failureResult(found.failure);
  const from = found.value;
  if (from.kind !== "video" && from.kind !== "image") {
    return failureResult({
      kind: "asset-not-visual",
      message: `The asset "${input.asset_id}" is of kind ${from.kind}. Only a video or a picture can be cut or made safe.`,
      hint: "Call list_assets with kind video or image and use one of those ids.",
    });
  }
  const newAssetId =
    input.new_asset_id ??
    `${input.asset_id}${from.kind === "video" ? "-cut" : "-safe"}`;
  const inUse = assetIdInUse({ context, assetId: newAssetId });
  if (inUse !== undefined) return inUse;
  const request = {
    context,
    input,
    from,
    file: join(context.store.folder, from.file),
    newAssetId,
  };
  const made =
    from.kind === "video"
      ? await cutVideoAsset(request)
      : await hidePictureAsset(request);
  if (!made.ok) return failureResult(made.failure);
  return addCutAsset({ context, from, newAssetId, made: made.value });
}

export function registerCutClip(context: HarnessContext): void {
  context.tools.add({
    name: "cut_clip",
    description:
      "Cut a part of a video asset from start_seconds to end_seconds into a new H.264 clip at the frame rate of the project, with no sound unless keep_sound. hide_regions hides rectangles in pixels of the source: blur (a strong pixelate and blur, for a face) or black (a solid box, for text that must never show), each for the whole clip or from its own start_seconds to end_seconds of the source. Give a picture asset with hide_regions and no times to make a safe copy of a still. The first asset stays. Check the result with preview_assets. It costs nothing.",
    inputSchema: cutClipInput,
    run: ({ input }) => cutClip({ context, input }),
  });
}
