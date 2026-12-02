import { describe, expect, it } from "vitest";
import type { Edit, ProjectStore } from "../index.js";
import { lockedProject } from "../testing/lockFixtures.js";

function planWithPurpose(options: {
  store: ProjectStore;
  shotId: string;
}): Edit {
  const bible = options.store.read().bible;
  const plan = bible.storyPlan;
  if (plan === undefined) throw new Error("The fixture has a plan");
  return {
    kind: "setBible",
    bible: {
      ...bible,
      storyPlan: {
        ...plan,
        shots: plan.shots.map((shot) =>
          shot.id === options.shotId
            ? { ...shot, purpose: "A new purpose" }
            : shot,
        ),
      },
    },
  };
}

function clipChange(changes: {
  startFrame?: number;
  durationFrames?: number;
}): Edit {
  return { kind: "updateClip", outputId: "wide", clipId: "clip-a", changes };
}

const pictureOfA: Edit = {
  kind: "setAssetLabel",
  assetId: "a-picture",
  label: "Another name",
};

describe("a locked shot", () => {
  it.each([
    {
      name: "the plan of the shot",
      edit: (store: ProjectStore) => planWithPurpose({ store, shotId: "a" }),
    },
    { name: "a picture of the shot", edit: () => pictureOfA },
    {
      name: "the length of its clip",
      edit: () => clipChange({ durationFrames: 60 }),
    },
    {
      name: "its lock",
      edit: () =>
        ({ kind: "setShotLock", shotId: "a", locked: false }) as const,
    },
    {
      name: "the lock of another shot",
      edit: () => ({ kind: "setShotLock", shotId: "b", locked: true }) as const,
    },
  ])(
    "refuses a change of the AI to $name and changes nothing",
    async ({ edit }) => {
      const store = await lockedProject();
      const before = store.read().revision;
      const changed = await store.applyChange({
        by: "ai",
        edits: [edit(store)],
      });
      expect(changed.ok || changed.failure.kind).toBe("shot-is-locked");
      expect(store.read().revision).toBe(before);
    },
  );

  it("names the locked shot in the refusal", async () => {
    const store = await lockedProject();
    const changed = await store.applyChange({ by: "ai", edits: [pictureOfA] });
    expect(changed.ok || changed.failure.shotIds).toEqual(["a"]);
  });

  it("lets the AI move the clip of a locked shot in time", async () => {
    const store = await lockedProject();
    const moved = await store.applyChange({
      by: "ai",
      edits: [clipChange({ startFrame: 30 })],
    });
    expect(moved.ok).toBe(true);
  });

  it("lets the AI change a shot that is not locked", async () => {
    const store = await lockedProject();
    const changed = await store.applyChange({
      by: "ai",
      edits: [planWithPurpose({ store, shotId: "b" })],
    });
    expect(changed.ok).toBe(true);
  });

  it("lets the person change and unlock a locked shot", async () => {
    const store = await lockedProject();
    const changed = await store.applyChange({
      by: "person",
      edits: [
        planWithPurpose({ store, shotId: "a" }),
        { kind: "setShotLock", shotId: "a", locked: false },
      ],
    });
    expect(changed.ok).toBe(true);
    expect(store.read().bible.storyPlan?.shots[0]?.locked).toBeUndefined();
  });

  it("refuses a change with no caller, as a change of the AI", async () => {
    const store = await lockedProject();
    const changed = await store.applyEdits([pictureOfA]);
    expect(changed.ok || changed.failure.kind).toBe("shot-is-locked");
  });
});
