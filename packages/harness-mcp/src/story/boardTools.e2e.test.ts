import { describe, expect, it } from "vitest";
import { dressDraftStory } from "../testing/leadDesignFixture.js";
import { setPlan, shotOf } from "../testing/storyFixture.js";
import { picture, startTakeHarness } from "../testing/takeHarness.js";

const prose = ["The smith lights the forge.", "The steel cracks."];

async function namedStory() {
  const harness = await startTakeHarness({ videoStyle: "ai-video" });
  await dressDraftStory({ harness, shotIds: ["a"] });
  await harness.call({
    name: "set_story_plan",
    arguments: {
      logline: "A smith forges a blade for her brother.",
      want: "A blade that will not break",
      obstacle: "The steel cracks when it cools",
      change: "She learns to fold the steel",
      shots: [
        { ...shotOf({ shot_id: "a" }), name: "The forge wakes" },
        shotOf({ shot_id: "b" }),
      ],
      chapters: [
        {
          chapter_id: "one",
          title: "The forge",
          shot_ids: ["a"],
          paragraphs: prose,
        },
        { chapter_id: "two", title: "The crack", shot_ids: ["b"] },
      ],
    },
  });
  return harness;
}

describe("names, prose, and the lock of the Board", { timeout: 60_000 }, () => {
  it("keeps a shot name and the prose of a chapter when a later plan leaves them out", async () => {
    const harness = await namedStory();

    await setPlan({ harness, shots: [{ shot_id: "a" }, { shot_id: "b" }] });

    const plan = harness.store.read().bible.storyPlan;
    expect(plan?.shots[0]?.name).toBe("The forge wakes");
    expect(plan?.chapters?.[0]?.paragraphs).toEqual(prose);
  });

  it("renames a shot and writes the prose of a chapter", async () => {
    const harness = await namedStory();

    await harness.call({
      name: "set_shot_name",
      arguments: { shot_id: "b", name: "The blade bends" },
    });
    await harness.call({
      name: "set_chapter_text",
      arguments: { chapter_id: "two", paragraphs: ["It bends."] },
    });

    const plan = harness.store.read().bible.storyPlan;
    expect(plan?.shots[1]?.name).toBe("The blade bends");
    expect(plan?.chapters?.[1]?.paragraphs).toEqual(["It bends."]);
  });

  it("refuses a lock from the AI", async () => {
    const harness = await namedStory();

    const locked = await harness.call({
      name: "set_shot_lock",
      arguments: { shot_id: "a", locked: true },
    });

    expect(locked.data).toMatchObject({ kind: "shot-is-locked" });
    expect(
      harness.store.read().bible.storyPlan?.shots[0]?.locked,
    ).toBeUndefined();
  });

  it("keeps a locked shot from a new plan and from a new picture of the AI", async () => {
    const harness = await namedStory();
    await harness.store.applyChange({
      by: "person",
      edits: [{ kind: "setShotLock", shotId: "a", locked: true }],
    });
    const assetCount = harness.store.read().assets.length;

    const replanned = await setPlan({
      harness,
      shots: [
        { shot_id: "a", action: "She drops the blade" },
        { shot_id: "b" },
      ],
    });
    const made = await harness.call({
      name: "generate_assets",
      arguments: { calls: [{ ...picture("a-again"), shot_id: "a" }] },
    });

    expect(replanned.data).toMatchObject({ kind: "shot-is-locked" });
    expect(JSON.stringify(made.data)).toContain("shot-is-locked");
    expect(harness.store.read().assets).toHaveLength(assetCount);
  });
});
