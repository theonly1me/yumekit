import { readdir, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import type { ProjectSnapshot } from "@yumekit/project";
import {
  framePictureFolderOf,
  framePicturesRootOf,
} from "./framePictureFolder.js";

const unfinishedFolderMark = ".making-";

async function namesIn(folder: string): Promise<string[]> {
  try {
    return await readdir(folder);
  } catch {
    return [];
  }
}

export async function removeUnusedFramePictures(options: {
  projectFolder: string;
  snapshot: ProjectSnapshot;
}): Promise<void> {
  const { projectFolder, snapshot } = options;
  const keptNames = new Set(
    snapshot.assets
      .filter((asset) => asset.kind === "video")
      .map((asset) =>
        basename(
          framePictureFolderOf({
            projectFolder,
            asset,
            framesPerSecond: snapshot.project.framesPerSecond,
          }),
        ),
      ),
  );
  const root = framePicturesRootOf(projectFolder);
  const unused = (await namesIn(root)).filter(
    (name) => !keptNames.has(name) && !name.includes(unfinishedFolderMark),
  );
  await Promise.all(
    unused.map((name) =>
      rm(join(root, name), { recursive: true, force: true }),
    ),
  );
}
