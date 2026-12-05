import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderVideo } from "./index.js";
import { decodeAudio, loudness } from "./testing/probe.js";
import {
  createRenderProject,
  moduleScene,
  temporaryFolder,
} from "./testing/renderProject.js";
import { movingSquareCode } from "./testing/sceneCodes.js";
import { addToneAsset, toneWav } from "./testing/toneWav.js";
import { valueOf } from "./testing/valueOf.js";

function project(options: { ducked: boolean }) {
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

async function levelUnderVoiceInDecibels(options: {
  ducked: boolean;
}): Promise<number> {
  const folder = await project(options);
  const destination = join(await temporaryFolder(), "film.mp4");
  valueOf(
    await renderVideo({ folder, outputId: "wide", destination, scale: 0.25 }),
  );
  const samples = await decodeAudio(destination);
  const withVoice = loudness({ samples, fromSeconds: 0.5, toSeconds: 1.5 });
  const musicAlone = loudness({ samples, fromSeconds: 2.6, toSeconds: 3.6 });
  return 20 * Math.log10(withVoice / musicAlone);
}

describe("ducking in the mix", () => {
  it("lowers the music while the voice speaks, and leaves it loud after the voice", async () => {
    const plain = await levelUnderVoiceInDecibels({ ducked: false });
    const ducked = await levelUnderVoiceInDecibels({ ducked: true });

    expect(plain).toBeGreaterThan(0.5);
    expect(ducked).toBeLessThan(-2);
  });
});
