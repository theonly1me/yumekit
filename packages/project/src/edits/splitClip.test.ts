import { describe, expect, it } from "vitest";
import {
  clipsOfMainTrack,
  projectWithOneClip,
} from "../testing/projectFixtures.js";

const split = (atFrame: number) => ({
  kind: "splitClip" as const,
  outputId: "wide",
  clipId: "open",
  atFrame,
  newClipId: "open-2",
});

describe("splitClip and crop", () => {
  it("cuts a clip in two at a frame, and the second part starts later inside its scene", async () => {
    const store = await projectWithOneClip();

    const changed = await store.applyEdits([split(12)]);

    expect(changed.ok).toBe(true);
    expect(clipsOfMainTrack(store)).toEqual([
      {
        id: "open",
        sceneId: "intro",
        startFrame: 0,
        durationFrames: 12,
        sceneStartFrame: 0,
      },
      {
        id: "open-2",
        sceneId: "intro",
        startFrame: 12,
        durationFrames: 18,
        sceneStartFrame: 12,
      },
    ]);
    await store.undo();
    expect(clipsOfMainTrack(store)).toHaveLength(1);
  });

  it.each([0, 30, 45])(
    "refuses a split at frame %i, which is not inside the clip",
    async (atFrame) => {
      const store = await projectWithOneClip();

      const changed = await store.applyEdits([split(atFrame)]);

      expect(changed.ok || changed.failure.kind).toBe("invalid-value");
      expect(clipsOfMainTrack(store)).toHaveLength(1);
    },
  );

  it("sets a crop on a scene clip, keeps it through a split, and null removes it", async () => {
    const store = await projectWithOneClip();
    const crop = { centerX: 0.3, centerY: 0.5, zoom: 2 };

    await store.applyEdits([
      {
        kind: "updateClip",
        outputId: "wide",
        clipId: "open",
        changes: { crop },
      },
      split(10),
    ]);
    expect(clipsOfMainTrack(store)).toMatchObject([{ crop }, { crop }]);
    await store.applyEdits([
      {
        kind: "updateClip",
        outputId: "wide",
        clipId: "open",
        changes: { crop: null },
      },
    ]);
    expect(clipsOfMainTrack(store)[0]).not.toHaveProperty("crop");
  });

  it("refuses a zoom under 1", async () => {
    const store = await projectWithOneClip();

    const changed = await store.applyEdits([
      {
        kind: "updateClip",
        outputId: "wide",
        clipId: "open",
        changes: { crop: { centerX: 0.5, centerY: 0.5, zoom: 0.5 } },
      },
    ]);

    expect(changed.ok).toBe(false);
  });
});
