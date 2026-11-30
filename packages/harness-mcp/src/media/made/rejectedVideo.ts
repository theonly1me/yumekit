import {
  type Edit,
  type ProjectStore,
  generatedClipShapeFailure,
} from "@yumekit/project";
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { copyFile } from "node:fs/promises";
import { posix, join } from "node:path";
import type { HarnessFailure } from "../../results.js";
import type { GenerateAssetInput } from "../generateAssetInput.js";

export async function rejectedVideoFailure(options: {
  store: ProjectStore;
  request: GenerateAssetInput;
  asset: Extract<Edit, { kind: "addAsset" }>["asset"];
}): Promise<HarnessFailure | undefined> {
  const { store, request, asset } = options;
  const { width_pixels: width, height_pixels: height } = request.input;
  if (
    asset.kind !== "video" ||
    typeof width !== "number" ||
    typeof height !== "number"
  )
    return undefined;
  const failure = generatedClipShapeFailure({
    asset,
    target: { widthPixels: width, heightPixels: height },
  });
  if (failure === undefined) return undefined;
  const id = `rejected-${randomUUID()}`;
  const file = posix.join(
    posix.dirname(asset.file),
    id + posix.extname(asset.file),
  );
  await copyFile(
    join(store.folder, asset.file),
    join(store.folder, file),
    constants.COPYFILE_EXCL | constants.COPYFILE_FICLONE,
  );
  const stored = await store.applyEdits([
    { kind: "addAsset", asset: { ...asset, id, file } },
  ]);
  return stored.ok
    ? failure
    : {
        ...stored.failure,
        hint: "Check the project folder before making another clip.",
      };
}
