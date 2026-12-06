import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { measureFileLoudness, renderVideo } from "./index.js";
import { decodeAudio, loudness } from "./testing/probe.js";
import {
  createRenderProject,
  moduleScene,
  temporaryFolder,
} from "./testing/renderProject.js";
import { movingSquareCode } from "./testing/sceneCodes.js";
import { addToneAsset, toneWav } from "./testing/toneWav.js";
import { valueOf } from "./testing/valueOf.js";

const outputFrames = 120;

function project(fades: { fadeInFrames?: number; fadeOutFrames?: number }) {
  return createRenderProject({
    edits: async (store) => [
      moduleScene({ sceneId: "square", code: movingSquareCode }),
      await addToneAsset({
        folder: store.folder,
        assetId: "music",
        durationFrames: outputFrames,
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
                  durationFrames: outputFrames,
                  sceneStartFrame: 0,
                },
              ],
            },
            {
              id: "music",
              kind: "audio",
              clips: [
                {
                  id: "bed",
                  assetId: "music",
                  startFrame: 0,
                  durationFrames: outputFrames,
                  assetStartFrame: 0,
                  gainDecibels: 0,
                  ...fades,
                },
              ],
            },
          ],
        },
      },
    ],
  });
}

async function rendered(fades: {
  fadeInFrames?: number;
  fadeOutFrames?: number;
}) {
  const folder = await project(fades);
  const destination = join(await temporaryFolder(), "film.mp4");
  valueOf(
    await renderVideo({ folder, outputId: "wide", destination, scale: 0.25 }),
  );
  return destination;
}

function levelOf(options: { samples: Int16Array; fromSeconds: number }) {
  return loudness({ ...options, toSeconds: options.fromSeconds + 0.2 });
}

describe("fades of an audio clip", () => {
  it("rises from silence at the start and falls to silence at the end", async () => {
    const samples = await decodeAudio(
      await rendered({ fadeInFrames: 30, fadeOutFrames: 30 }),
    );
    const middle = levelOf({ samples, fromSeconds: 2 });

    expect(levelOf({ samples, fromSeconds: 0 }) / middle).toBeLessThan(0.3);
    expect(levelOf({ samples, fromSeconds: 1.5 }) / middle).toBeGreaterThan(
      0.9,
    );
    expect(levelOf({ samples, fromSeconds: 3.8 }) / middle).toBeLessThan(0.3);
  });

  it("measures the integrated loudness and the true peak of the file", async () => {
    const measured = await measureFileLoudness(await rendered({}));

    expect(measured?.integratedLufs).toBeCloseTo(-14, 0);
    expect(measured?.truePeakDecibels).toBeLessThanOrEqual(-0.5);
  });
});
