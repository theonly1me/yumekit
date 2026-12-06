import type { Ducking } from "@yumekit/project";
import { createRenderProject, moduleScene } from "./renderProject.js";
import { movingSquareCode } from "./sceneCodes.js";
import { addToneAsset, toneWav } from "./toneWav.js";

export function duckedProject(options: { ducked: boolean; ducking?: Ducking }) {
  return createRenderProject({
    edits: async (store) => [
      moduleScene({ sceneId: "square", code: movingSquareCode }),
      await addToneAsset({
        folder: store.folder,
        assetId: "voice",
        durationFrames: 60,
      }),
      await addToneAsset({
        folder: store.folder,
        assetId: "music",
        durationFrames: 120,
        content: toneWav({ seconds: 4, frequencyHertz: 220 }),
      }),
      {
        kind: "setTimeline",
        timeline: {
          outputId: "wide",
          tracks: [
            {
              id: "scenes",
              kind: "scene",
              clips: [
                {
                  id: "move",
                  sceneId: "square",
                  startFrame: 0,
                  durationFrames: 120,
                  sceneStartFrame: 0,
                },
              ],
            },
            {
              id: "voice",
              kind: "audio",
              clips: [
                {
                  id: "line",
                  assetId: "voice",
                  startFrame: 0,
                  durationFrames: 60,
                  assetStartFrame: 0,
                  gainDecibels: -6,
                },
              ],
            },
            {
              id: "music",
              kind: "audio",
              ...(options.ducked ? { duckUnder: "voice" } : {}),
              ...(options.ducking === undefined
                ? {}
                : { ducking: options.ducking }),
              clips: [
                {
                  id: "bed",
                  assetId: "music",
                  startFrame: 0,
                  durationFrames: 120,
                  assetStartFrame: 0,
                  gainDecibels: 0,
                },
              ],
            },
          ],
        },
      },
    ],
  });
}
