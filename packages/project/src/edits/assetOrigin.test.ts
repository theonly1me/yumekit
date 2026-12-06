import { describe, expect, it } from "vitest";
import { openProject, type ImportOrigin } from "../index.js";
import {
  addAudioAsset,
  createTestProject,
} from "../testing/projectFixtures.js";

const kitebirdOrigin = {
  service: "Epidemic Sound",
  itemId: "kitebird-track-1",
  title: "Kitebird Morning",
  creators: ["Ledgerline"],
  part: "drums stem",
  license: "Covered by the subscription of the person",
};

async function importedTrack(origin: ImportOrigin) {
  const store = await createTestProject();
  const addTrack = await addAudioAsset({
    store,
    assetId: "kitebird",
    durationFrames: 90,
  });
  const applied = await store.applyEdits([
    {
      ...addTrack,
      asset: {
        ...addTrack.asset,
        source: { kind: "import", originalName: "kitebird.wav", origin },
      },
    },
  ]);
  return { store, applied };
}

describe("the origin of an imported asset", () => {
  it("keeps the service, the item id, and the part after the project opens again", async () => {
    const { store, applied } = await importedTrack(kitebirdOrigin);
    expect(applied.ok).toBe(true);
    const opened = await openProject({ folder: store.folder });
    if (!opened.ok) throw new Error(opened.failure.message);
    expect(opened.value.read().assets[0]?.source).toEqual({
      kind: "import",
      originalName: "kitebird.wav",
      origin: kitebirdOrigin,
    });
  });

  it("refuses an origin with no item id", async () => {
    const { store, applied } = await importedTrack({
      service: "Epidemic Sound",
      itemId: " ",
    });
    expect(applied.ok).toBe(false);
    expect(store.read().assets).toEqual([]);
  });

  it("adds the origin to a file that was imported without one, and one undo removes it", async () => {
    const store = await createTestProject();
    await store.applyEdits([
      await addAudioAsset({ store, assetId: "kitebird", durationFrames: 90 }),
    ]);

    const applied = await store.applyEdits([
      { kind: "setAssetOrigin", assetId: "kitebird", origin: kitebirdOrigin },
    ]);

    expect(applied.ok).toBe(true);
    expect(store.read().assets[0]?.source).toMatchObject({
      origin: kitebirdOrigin,
    });
    await store.undo();
    expect(store.read().assets[0]?.source).not.toHaveProperty("origin");
  });
});
