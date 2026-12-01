import {
  sameAspectRatio,
  type JsonObject,
  type ProjectSnapshot,
} from "@yumekit/project";
import { join } from "node:path";
import type { HarnessFailure, Outcome } from "../results.js";
import type { GenerateAssetInput } from "./generateAssetInput.js";

const missingTextByCapability: Partial<
  Record<GenerateAssetInput["capability"], string>
> = {
  sharper:
    "A sharper copy needs media_asset_id, the picture or the video clip to copy.",
  "talking-clip":
    "A talking clip needs media_asset_id, the picture or the video clip of the person.",
};

export function mediaPathInput(options: {
  snapshot: ProjectSnapshot;
  projectFolder: string;
  request: GenerateAssetInput;
}): Outcome<JsonObject, HarnessFailure> {
  const { snapshot, request } = options;
  const assetId = request.media_asset_id;
  const missingText = missingTextByCapability[request.capability];
  if (missingText === undefined) {
    if (assetId === undefined) return { ok: true, value: {} };
    return {
      ok: false,
      failure: {
        kind: "invalid-value",
        message: `media_asset_id is for a sharper copy or a talking clip, not for ${request.capability}.`,
        hint: "Leave out media_asset_id, or use the capability sharper or talking-clip.",
      },
    };
  }
  const usable = snapshot.assets.filter(
    (asset) => asset.kind === "image" || asset.kind === "video",
  );
  const asset = usable.find((candidate) => candidate.id === assetId);
  if (asset !== undefined) {
    const { width_pixels: width, height_pixels: height } = request.input;
    if (
      request.capability === "talking-clip" &&
      typeof width === "number" &&
      typeof height === "number" &&
      asset.widthPixels !== undefined &&
      asset.heightPixels !== undefined &&
      !sameAspectRatio({
        first: { widthPixels: width, heightPixels: height },
        second: {
          widthPixels: asset.widthPixels,
          heightPixels: asset.heightPixels,
        },
      })
    ) {
      return {
        ok: false,
        failure: {
          kind: "video-aspect-ratio-mismatch",
          message: `The speaker asset "${asset.id}" measures ${String(asset.widthPixels)} by ${String(asset.heightPixels)}. The talking model uses its shape.`,
          hint: `Use a speaker reference with the output aspect ratio, or use a video model that can compose from the approved picture at the target size.`,
        },
      };
    }
    return {
      ok: true,
      value: { media_path: join(options.projectFolder, asset.file) },
    };
  }
  const ids = usable.map((candidate) => candidate.id);
  return {
    ok: false,
    failure: {
      kind: "asset-not-found",
      message:
        assetId === undefined
          ? missingText
          : `The project has no picture or video asset "${assetId}".`,
      hint: `Use one of these asset ids: ${ids.length === 0 ? "none" : ids.join(", ")}.`,
    },
  };
}
