import type { Edit } from "@yumekit/project";
import { describe, expect, it } from "vitest";
import { createPictureRenderer } from "./index.js";
import { decodePng } from "./testing/decodePng.js";
import {
  createRenderProject,
  moduleScene,
  smallOutput,
} from "./testing/renderProject.js";
import { valueOf } from "./testing/valueOf.js";

const halvesCode = `import { defineReactScene } from "@yumekit/scene";

export default defineReactScene(() => (
  <div style={{ position: "absolute", inset: 0, display: "flex" }}>
    <div style={{ flex: 1, background: "#ff0000" }} />
    <div style={{ flex: 1, background: "#0000ff" }} />
  </div>
));
`;

const otherOutput = { ...smallOutput, id: "other", label: "Other" };

function timelineOf(options: {
  outputId: string;
  crop?: { centerX: number; centerY: number; zoom: number };
}): Edit {
  return {
    kind: "setTimeline",
    timeline: {
      outputId: options.outputId,
      tracks: [
        {
          id: "main",
          kind: "scene",
          clips: [
            {
              id: "halves",
              sceneId: "halves",
              startFrame: 0,
              durationFrames: 10,
              sceneStartFrame: 0,
              ...(options.crop === undefined ? {} : { crop: options.crop }),
            },
          ],
        },
      ],
    },
  };
}

describe("a crop of a scene clip", () => {
  it("shows the cropped part in its own output, and the other output shows the whole picture", async () => {
    const folder = await createRenderProject({
      outputs: [smallOutput, otherOutput],
      edits: [
        moduleScene({ sceneId: "halves", code: halvesCode }),
        timelineOf({
          outputId: "wide",
          crop: { centerX: 0.25, centerY: 0.5, zoom: 2 },
        }),
        timelineOf({ outputId: "other" }),
      ],
    });
    const pictures = createPictureRenderer({ folder });
    const [cropped] = valueOf(
      await pictures.renderFrames({ outputId: "wide", frames: [0] }),
    );
    const [whole] = valueOf(
      await pictures.renderFrames({ outputId: "other", frames: [0] }),
    );
    await pictures.close();
    if (cropped === undefined || whole === undefined) {
      throw new Error("One frame of each output was asked for");
    }

    const right = { x: 310, y: 90 };
    expect((await decodePng(cropped.png)).pixelAt(right)).toEqual([255, 0, 0]);
    expect((await decodePng(whole.png)).pixelAt(right)).toEqual([0, 0, 255]);
  });
});
