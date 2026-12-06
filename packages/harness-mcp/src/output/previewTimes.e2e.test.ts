import { describe, expect, it } from "vitest";
import { startHarness, type ToolCall } from "../testing/harnessFixture.js";
import { tallOutput } from "../testing/sceneClipFixture.js";

const renderTimeout = 120_000;

const lateCode = `import { defineReactScene, useSeconds } from "@yumekit/scene";
export default defineReactScene(() => {
  const seconds = useSeconds();
  return <div style={{ position: "absolute", inset: 0, background: seconds < 4 ? "#000000" : "#ffffff" }} />;
});
`;

async function harnessWithLongScene() {
  const harness = await startHarness({ outputs: [tallOutput] });
  await harness.call({
    name: "put_work",
    arguments: {
      scenes: [{ scene_id: "long", title: "Long", code: lateCode }],
      timelines: [
        {
          output_id: "tall",
          tracks: [
            {
              id: "scenes",
              kind: "scene",
              clips: [
                { scene_id: "long", start_frame: 0, duration_frames: 180 },
              ],
            },
          ],
        },
      ],
    },
  });
  return harness;
}

function imagesOf(call: ToolCall): string[] {
  return call.result.content.flatMap((content) =>
    content.type === "image" ? [content.data] : [],
  );
}

describe("preview times", () => {
  it(
    "draws a scene alone at a time after its first 3 seconds",
    async () => {
      const harness = await harnessWithLongScene();

      const result = await harness.call({
        name: "preview_scenes",
        arguments: {
          output_id: "tall",
          scene_ids: ["long"],
          at_seconds: [1, 5],
        },
      });

      const [early, late] = imagesOf(result);
      expect(result.data).toMatchObject({
        pictures: [
          { frame: 30, seconds: 1 },
          { frame: 150, seconds: 5 },
        ],
      });
      expect(early).not.toBe(late);
    },
    renderTimeout,
  );

  it(
    "draws more than 8 evenly spaced frames of a part of the video",
    async () => {
      const harness = await harnessWithLongScene();

      const result = await harness.call({
        name: "preview_frames",
        arguments: {
          output_id: "tall",
          range: { from_seconds: 3.5, to_seconds: 4.5, count: 11 },
        },
      });

      expect(imagesOf(result)).toHaveLength(11);
      expect(result.data).toMatchObject({
        pictures: [105, 108, 111, 114, 117, 120, 123, 126, 129, 132, 135].map(
          (frame) => ({ frame }),
        ),
      });
    },
    renderTimeout,
  );

  it("refuses more than 16 pictures in one call", async () => {
    const harness = await harnessWithLongScene();

    const result = await harness.call({
      name: "preview_scenes",
      arguments: {
        output_id: "tall",
        scene_ids: ["long", "long"],
        range: { from_seconds: 0, to_seconds: 5, count: 9 },
      },
    });

    expect(result.data["kind"]).toBe("too-many-pictures");
  });
});
