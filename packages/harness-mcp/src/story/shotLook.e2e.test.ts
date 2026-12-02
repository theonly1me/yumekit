import { describe, expect, it } from "vitest";
import { dressDraftStory } from "../testing/leadDesignFixture.js";
import { setPlan } from "../testing/storyFixture.js";
import { startTakeHarness } from "../testing/takeHarness.js";

describe("the light and the color of a shot", { timeout: 60_000 }, () => {
  it("shows them in the work, and keeps them when a later plan leaves them out", async () => {
    const harness = await startTakeHarness({ videoStyle: "ai-video" });
    await dressDraftStory({ harness, shotIds: ["a"] });
    await setPlan({ harness, shots: [{ shot_id: "a" }] });

    const set = await harness.call({
      name: "set_shot_look",
      arguments: { shot_id: "a", light: "golden-hour", color: "faded-print" },
    });
    await setPlan({ harness, shots: [{ shot_id: "a" }] });

    expect(set.text).toContain(
      "The shot a has light golden-hour and color faded-print now.",
    );
    const work = await harness.call({ name: "get_work" });
    expect(work.text).toContain("golden-hour light, faded-print color");
  });
});
