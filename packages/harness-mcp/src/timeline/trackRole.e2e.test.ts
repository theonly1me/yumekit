import { describe, expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";

const titleScene = {
  scene_id: "intro",
  title: "Intro",
  kit_component: "title-card",
  props: { heading: "Hello" },
};

const clip = { scene_id: "intro", start_frame: 0, duration_frames: 30 };

describe("the role of a scene track", () => {
  it("keeps an overlay track apart from the scenes row, and names it in the work", async () => {
    const harness = await startHarness();
    await harness.call({ name: "put_scene", arguments: titleScene });

    await harness.call({
      name: "set_timeline",
      arguments: {
        output_id: "wide",
        tracks: [
          { id: "main", kind: "scene", clips: [{ id: "a", ...clip }] },
          {
            id: "titles",
            kind: "scene",
            role: "overlay",
            clips: [{ id: "b", ...clip }],
          },
        ],
      },
    });

    const timeline = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });
    expect(timeline.data).toMatchObject({
      tracks: [{ id: "main" }, { id: "titles", role: "overlay" }],
    });
    const work = await harness.call({ name: "get_work" });
    expect(work.text).toContain("Track titles (scene, overlay):");
    expect(work.text).toContain("Track main (scene):");
  });
});
