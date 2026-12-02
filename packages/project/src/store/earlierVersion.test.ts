import { describe, expect, it } from "vitest";
import { createTestProject } from "../testing/projectFixtures.js";

async function projectWithScripts(scripts: string[]) {
  const store = await createTestProject();
  for (const script of scripts) {
    await store.applyEdits([{ kind: "setScript", script }]);
  }
  return store;
}

describe("an earlier version", () => {
  it("reads the project as it was before the last steps, and changes nothing", async () => {
    const store = await projectWithScripts(["one", "two", "three"]);
    const revision = store.read().revision;

    const earlier = await store.readEarlier(2);

    expect(earlier.ok && earlier.value.script).toBe("one");
    expect(store.read().script).toBe("three");
    expect(store.read().revision).toBe(revision);
  });

  it("restores as a new step, so one undo brings back the newer version", async () => {
    const store = await projectWithScripts(["one", "two", "three"]);

    expect((await store.restoreEarlier(2)).ok).toBe(true);
    expect(store.read().script).toBe("one");
    expect((await store.undo()).ok).toBe(true);
    expect(store.read().script).toBe("three");
  });

  it("refuses a step that the history does not keep", async () => {
    const store = await projectWithScripts(["one"]);

    expect(await store.readEarlier(2)).toEqual({
      ok: false,
      failure: "not-kept",
    });
    expect(await store.restoreEarlier(0)).toEqual({
      ok: false,
      failure: "not-kept",
    });
  });
});
