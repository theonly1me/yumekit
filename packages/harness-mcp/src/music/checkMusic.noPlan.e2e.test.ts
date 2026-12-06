import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../testing/harnessFixture.js";
import { track } from "../testing/musicTrack.js";

async function fiveSecondVideo(harness: Harness): Promise<void> {
  await harness.call({
    name: "put_work",
    arguments: {
      scenes: [
        {
          scene_id: "idea",
          title: "Idea",
          kit_component: "title-card",
          props: { heading: "One idea" },
        },
      ],
      timelines: [
        {
          output_id: "wide",
          tracks: [
            {
              id: "scenes",
              kind: "scene",
              clips: [
                {
                  id: "idea",
                  scene_id: "idea",
                  start_frame: 0,
                  duration_frames: 150,
                },
              ],
            },
          ],
        },
      ],
    },
  });
}

describe("check_music with no story plan", () => {
  it("picks the start where the level stays even over the video", async () => {
    const harness = await startHarness();
    await fiveSecondVideo(harness);
    const assetId = await track({ harness, shape: "loud-then-fading" });

    const result = await harness.call({
      name: "check_music",
      arguments: { asset_id: assetId },
    });

    expect(result.isError).toBe(false);
    expect(result.data["map"]).toBe("steady");
    expect(result.data["start_seconds"]).toBeGreaterThanOrEqual(7);
    expect(result.data["warnings"]).toEqual([]);
    expect(result.data["stored"]).toBe(false);
    expect(harness.store.read().bible.storyPlan).toBeUndefined();
  });

  it("warns when the level moves a lot under the whole track", async () => {
    const harness = await startHarness();
    const assetId = await track({ harness, shape: "quiet-then-rising" });

    const result = await harness.call({
      name: "check_music",
      arguments: { asset_id: assetId },
    });

    expect(result.data["start_seconds"]).toBe(0);
    expect(JSON.stringify(result.data["warnings"])).toContain(
      "A voice over it can sound uneven.",
    );
  });
});
