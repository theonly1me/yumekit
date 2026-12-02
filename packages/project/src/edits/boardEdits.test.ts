import { describe, expect, it } from "vitest";
import { openProject, type Edit } from "../index.js";
import { addPicture, projectWithPlan } from "../testing/takeFixtures.js";

const chapters = [
  { id: "harbor", title: "The harbor", shotIds: ["a"] },
  { id: "crossing", title: "The crossing", shotIds: ["b"] },
];

describe("the edits of the Board", () => {
  it("setChapterText stores the prose of a chapter, keeps it after a reopen, and undo removes it", async () => {
    const store = await projectWithPlan(["a", "b"]);
    await store.applyEdits([{ kind: "setChapters", chapters }]);
    const paragraphs = ["Wren takes the ferry out.", "The fog arrives."];
    const set = await store.applyEdits([
      { kind: "setChapterText", chapterId: "crossing", paragraphs },
    ]);
    expect(set.ok).toBe(true);
    const opened = await openProject({ folder: store.folder });
    expect(
      opened.ok && opened.value.read().bible.storyPlan?.chapters?.[1],
    ).toMatchObject({ id: "crossing", paragraphs });
    await store.undo();
    expect(store.read().bible.storyPlan?.chapters?.[1]).toEqual(chapters[1]);
  });

  it("setChapterText with no paragraphs removes the prose", async () => {
    const store = await projectWithPlan(["a", "b"]);
    await store.applyEdits([{ kind: "setChapters", chapters }]);
    await store.applyEdits([
      { kind: "setChapterText", chapterId: "harbor", paragraphs: ["Text."] },
      { kind: "setChapterText", chapterId: "harbor", paragraphs: [] },
    ]);
    expect(store.read().bible.storyPlan?.chapters?.[0]).toEqual(chapters[0]);
  });

  it("renameShot and setShotLock change only their shot", async () => {
    const store = await projectWithPlan(["a", "b"]);
    await store.applyChange({
      by: "person",
      edits: [
        { kind: "renameShot", shotId: "b", name: "Wren casts off" },
        { kind: "setShotLock", shotId: "b", locked: true },
      ],
    });
    const [first, second] = store.read().bible.storyPlan?.shots ?? [];
    expect(first?.name).toBeUndefined();
    expect(second).toMatchObject({ name: "Wren casts off", locked: true });
  });

  it("setAssetLabel names one asset", async () => {
    const store = await projectWithPlan(["a"]);
    await addPicture({ store, assetId: "a-picture", shotId: "a" });
    await store.applyEdits([
      { kind: "setAssetLabel", assetId: "a-picture", label: "Wren at dawn" },
    ]);
    expect(store.read().assets[0]?.label).toBe("Wren at dawn");
  });

  it("setAssetDiscarded discards an asset and restores it", async () => {
    const store = await projectWithPlan(["a"]);
    await addPicture({ store, assetId: "a-picture", shotId: "a" });

    await store.applyEdits([
      { kind: "setAssetDiscarded", assetId: "a-picture", discarded: true },
    ]);
    expect(store.read().assets[0]?.discarded).toBe(true);
    await store.applyEdits([
      { kind: "setAssetDiscarded", assetId: "a-picture", discarded: false },
    ]);
    expect(store.read().assets[0]).not.toHaveProperty("discarded");
  });

  const missing: Edit[] = [
    { kind: "setChapterText", chapterId: "nowhere", paragraphs: ["Text."] },
    { kind: "renameShot", shotId: "nowhere", name: "Name" },
    { kind: "setShotLock", shotId: "nowhere", locked: true },
    { kind: "setAssetLabel", assetId: "nowhere", label: "Name" },
  ];

  it.each(missing)("$kind refuses an id that is not there", async (edit) => {
    const store = await projectWithPlan(["a"]);
    const changed = await store.applyChange({ by: "person", edits: [edit] });
    expect(changed.ok || changed.failure.kind).toBe("not-found");
  });
});
