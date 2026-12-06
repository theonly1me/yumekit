import { describe, expect, it } from "vitest";
import { startHarness } from "../../testing/harnessFixture.js";
import { filmWork } from "../workFixture.js";

async function filmHarness() {
  const harness = await startHarness();
  await harness.call({ name: "put_work", arguments: filmWork });
  return harness;
}

describe("edit_scenes", () => {
  it("changes one line of a scene without the rest of its code", async () => {
    const harness = await filmHarness();
    const before = harness.store.read();

    const edited = await harness.call({
      name: "edit_scenes",
      arguments: {
        code_edits: [
          {
            scene_id: "hook",
            old_text: "frame / 10",
            new_text: "frame / ('$&'.length + 1)",
          },
        ],
      },
    });

    const after = harness.store.read();
    expect(edited.isError).toBe(false);
    expect(after.sceneCode["hook"]).toBe(
      before.sceneCode["hook"]
        ?.split("frame / 10")
        .join("frame / ('$&'.length + 1)"),
    );
    expect(after.sceneCode["proof"]).toBe(before.sceneCode["proof"]);
    await harness.call({ name: "undo" });
    expect(harness.store.read().sceneCode).toEqual(before.sceneCode);
  });

  it("makes the same fix in several scenes and a kit prop in one change", async () => {
    const harness = await filmHarness();
    const before = harness.store.read();

    const edited = await harness.call({
      name: "edit_scenes",
      arguments: {
        code_edits: ["hook", "proof"].map((sceneId) => ({
          scene_id: sceneId,
          old_text: "padding: margin * 8",
          new_text: "padding: margin * 2",
        })),
        prop_changes: [{ scene_id: "end", set: { heading: "Made by hand" } }],
      },
    });

    const after = harness.store.read();
    expect(String(edited.data["scene_ids"]).split(",").sort()).toEqual([
      "end",
      "hook",
      "proof",
    ]);
    expect(after.revision).toBe(before.revision + 1);
    expect(after.sceneCode["proof"]).toContain("padding: margin * 2");
    expect(
      after.scenes.find((scene) => scene.id === "end")?.source.props,
    ).toEqual({
      heading: "Made by hand",
    });
  });

  it("changes nothing when old_text is missing or occurs twice", async () => {
    const harness = await filmHarness();
    const before = harness.store.read();

    const missing = await harness.call({
      name: "edit_scenes",
      arguments: {
        code_edits: [
          { scene_id: "hook", old_text: "frame / 10", new_text: "frame / 4" },
          { scene_id: "proof", old_text: "no such text", new_text: "" },
        ],
      },
    });
    const twice = await harness.call({
      name: "edit_scenes",
      arguments: {
        code_edits: [
          { shared_name: "layout", old_text: "export", new_text: "export" },
        ],
      },
    });

    expect(missing.data["kind"]).toBe("edit-text-not-found");
    expect(twice.data["kind"]).toBe("edit-text-not-unique");
    expect(harness.store.read()).toEqual(before);
  });

  it("checks each scene that imports a changed shared module", async () => {
    const harness = await filmHarness();
    const before = harness.store.read();

    const broken = await harness.call({
      name: "edit_scenes",
      arguments: {
        code_edits: [
          {
            shared_name: "layout",
            old_text: "export const ink",
            new_text: "const ink",
          },
        ],
      },
    });
    const renamed = await harness.call({
      name: "edit_scenes",
      arguments: {
        code_edits: [
          { shared_name: "layout", old_text: "#f4f1ea", new_text: "#ffffff" },
        ],
      },
    });

    expect(broken.data["kind"]).toBe("work-not-valid");
    expect(String(broken.data["message"])).toContain(
      "edit_scenes changed nothing",
    );
    expect(renamed.isError).toBe(false);
    expect(harness.store.read().sharedCode["layout"]).toContain("#ffffff");
    expect(harness.store.read().sceneCode).toEqual(before.sceneCode);
  });
});
