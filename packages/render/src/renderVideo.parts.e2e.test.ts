import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { renderVideo } from "./index.js";
import { streamSeconds } from "./testing/probe.js";
import {
  createRenderProject,
  moduleScene,
  sceneTracks,
  temporaryFolder,
} from "./testing/renderProject.js";
import { addToneAsset } from "./testing/toneWav.js";
import { valueOf } from "./testing/valueOf.js";

const runFile = promisify(execFile);
const frameCount = 271;
const grayStep = 4;
const grayLevels = 64;

const grayByFrameCode = `import { defineReactScene, useFrame } from "@yumekit/scene";

export default defineReactScene(() => {
  const level = (useFrame() % ${String(grayLevels)}) * ${String(grayStep)};
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: \`rgb(\${level}, \${level}, \${level})\`,
      }}
    />
  );
});
`;

async function grayOfEachFrame(file: string): Promise<number[]> {
  const { stdout } = await runFile(
    "ffmpeg",
    [
      ...["-v", "error", "-i", file],
      ...["-vf", "scale=1:1", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
    ],
    { encoding: "buffer", maxBuffer: 1_000_000 },
  );
  return [...stdout];
}

describe("a video render on several pages", () => {
  it("keeps every frame once and in order, and keeps the sound as long as the picture", async () => {
    const folder = await createRenderProject({
      edits: async (store) => [
        moduleScene({ sceneId: "gray", code: grayByFrameCode }),
        await addToneAsset({
          folder: store.folder,
          assetId: "tone",
          durationFrames: 60,
        }),
        sceneTracks({
          tracks: [
            [
              {
                id: "gray",
                sceneId: "gray",
                startFrame: 0,
                durationFrames: frameCount,
              },
            ],
          ],
          audioClips: [
            {
              id: "beep",
              assetId: "tone",
              startFrame: 130,
              durationFrames: 60,
              assetStartFrame: 0,
              gainDecibels: 0,
            },
          ],
        }),
      ],
    });
    const destination = join(await temporaryFolder(), "gray.mp4");

    valueOf(
      await renderVideo({ folder, outputId: "wide", destination, scale: 0.25 }),
    );

    const grays = await grayOfEachFrame(destination);
    expect(grays).toHaveLength(frameCount);
    grays.forEach((...[gray, frame]) => {
      expect(Math.abs(gray - (frame % grayLevels) * grayStep)).toBeLessThan(
        grayStep / 2,
      );
    });
    const seconds = await streamSeconds(destination);
    expect(seconds.video).toBeCloseTo(frameCount / 30, 5);
    expect(
      Math.abs((seconds.audio ?? 0) - (seconds.video ?? 0)),
    ).toBeLessThanOrEqual(1 / 30);
  });
});
