import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { openProject } from "@yumekit/project";
import { describe, expect, it } from "vitest";
import { removeUnusedFramePictures, renderFrame } from "../index.js";
import { movingMarkerVideo } from "../testing/testVideo.js";
import { valueOf } from "../testing/valueOf.js";
import { createVideoProject } from "../testing/videoProject.js";

async function addFolder(options: { root: string; name: string }) {
  await mkdir(join(options.root, options.name), { recursive: true });
  await writeFile(join(options.root, options.name, "000001.jpg"), "picture");
}

describe("removeUnusedFramePictures", () => {
  it("removes the frame pictures of a video the project no longer has and of another frame rate, and keeps the rest", async () => {
    const folder = await createVideoProject({
      video: movingMarkerVideo,
      clipFrames: 30,
    });
    valueOf(
      await renderFrame({ folder, outputId: "wide", frame: 0, scale: 0.25 }),
    );
    const root = join(folder, ".cache", "video-frames");
    const [current] = await readdir(root);
    if (current === undefined) throw new Error("The render made no cache");
    const unfinished = "sha256-removed-30.making-1234";
    await addFolder({ root, name: "sha256-removed-30" });
    await addFolder({ root, name: current.replace(/-\d+$/, "-7") });
    await addFolder({ root, name: unfinished });
    const opened = await openProject({ folder });
    if (!opened.ok) throw new Error(opened.failure.message);

    await removeUnusedFramePictures({
      projectFolder: folder,
      snapshot: opened.value.read(),
    });

    expect((await readdir(root)).toSorted()).toEqual(
      [current, unfinished].toSorted(),
    );
  });
});
