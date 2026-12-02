import type { ProjectStore } from "../index.js";
import { writeProjectFile } from "./projectFixtures.js";
import { addPicture, projectWithPlan } from "./takeFixtures.js";

export async function lockedProject(): Promise<ProjectStore> {
  const store = await projectWithPlan(["a", "b"]);
  await addPicture({ store, assetId: "a-picture", shotId: "a" });
  const file = "assets/files/a-clip.mp4";
  await writeProjectFile({ folder: store.folder, file, content: "a-clip" });
  const applied = await store.applyChange({
    by: "person",
    edits: [
      {
        kind: "addAsset",
        asset: {
          id: "a-clip",
          kind: "video",
          file,
          durationFrames: 120,
          source: {
            kind: "tool",
            server: "sample",
            tool: "generate_video",
            input: { prompt: "a", shot_id: "a" },
          },
        },
      },
      {
        kind: "putScene",
        scene: {
          id: "video-a",
          title: "a",
          notes: "",
          source: {
            kind: "kit",
            component: "video-clip",
            props: { assetId: "a-clip" },
          },
        },
      },
      {
        kind: "setTimeline",
        timeline: {
          outputId: "wide",
          tracks: [
            {
              id: "main",
              kind: "scene",
              clips: [
                {
                  id: "clip-a",
                  sceneId: "video-a",
                  startFrame: 0,
                  durationFrames: 90,
                  sceneStartFrame: 0,
                },
              ],
            },
          ],
        },
      },
      { kind: "setShotLock", shotId: "a", locked: true },
    ],
  });
  if (!applied.ok) throw new Error(applied.failure.message);
  return store;
}
