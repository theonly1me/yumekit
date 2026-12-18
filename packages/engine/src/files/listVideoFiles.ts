import { readdir, stat } from "node:fs/promises";
import { extname, join } from "node:path";
import { exportsFolderOf } from "../exports/exportFiles.js";
import type { FileLinkFolder } from "./fileLinks.js";

export interface ListedVideoFile {
  folder: FileLinkFolder;
  fileName: string;
  path: string;
  bytes: number;
  modifiedAt: string;
}

const videoExtensions = new Set([".mp4", ".mov", ".webm"]);

async function readVideoFolder(options: {
  folderPath: string;
  folder: FileLinkFolder;
}): Promise<ListedVideoFile[]> {
  let entries;
  try {
    entries = await readdir(options.folderPath, { withFileTypes: true });
  } catch {
    return [];
  }
  const files: ListedVideoFile[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!videoExtensions.has(extname(entry.name).toLowerCase())) continue;
    const fullPath = join(options.folderPath, entry.name);
    const info = await stat(fullPath).catch(() => undefined);
    if (!info?.isFile()) continue;
    files.push({
      folder: options.folder,
      fileName: entry.name,
      path: fullPath,
      bytes: info.size,
      modifiedAt: info.mtime.toISOString(),
    });
  }
  return files;
}

export async function listVideoFiles(
  projectFolder: string,
): Promise<ListedVideoFile[]> {
  const [exported, rendered] = await Promise.all([
    readVideoFolder({
      folderPath: exportsFolderOf(projectFolder),
      folder: "exports",
    }),
    readVideoFolder({
      folderPath: join(projectFolder, "renders"),
      folder: "renders",
    }),
  ]);
  return [...exported, ...rendered].sort((...[first, second]) => {
    const timeDiff =
      Date.parse(second.modifiedAt) - Date.parse(first.modifiedAt);
    if (timeDiff !== 0) return timeDiff;
    if (first.folder !== second.folder) {
      return first.folder === "exports" ? -1 : 1;
    }
    return first.fileName.localeCompare(second.fileName);
  });
}
