import { describe, expect, it } from "vitest";
import { projectWithPlan } from "../testing/takeFixtures.js";

describe("the look of a shot", () => {
  it("sets the light and the color, keeps a choice that the edit leaves out, and removes one with null", async () => {
    const store = await projectWithPlan(["a", "b"]);
    const cameraOf = (shotId: string) =>
      store.read().bible.storyPlan?.shots.find((shot) => shot.id === shotId)
        ?.camera;
    const before = cameraOf("a");

    await store.applyEdits([
      { kind: "setShotLook", shotId: "a", light: "dawn", color: "warm-film" },
    ]);
    expect(cameraOf("a")).toEqual({
      ...before,
      light: "dawn",
      color: "warm-film",
    });

    await store.applyEdits([{ kind: "setShotLook", shotId: "a", light: null }]);
    expect(cameraOf("a")).toEqual({ ...before, color: "warm-film" });
    expect(cameraOf("b")).not.toHaveProperty("color");
  });

  it("refuses a change of the look of a locked shot by the AI", async () => {
    const store = await projectWithPlan(["a"]);
    await store.applyChange({
      by: "person",
      edits: [{ kind: "setShotLock", shotId: "a", locked: true }],
    });

    const changed = await store.applyChange({
      by: "ai",
      edits: [{ kind: "setShotLook", shotId: "a", light: "night" }],
    });

    expect(changed.ok).toBe(false);
  });
});
