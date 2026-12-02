import { describe, expect, it } from "vitest";
import type { Asset, Scene } from "../engine/snapshot.js";
import { sceneNameOf } from "./index.js";

const asset: Asset = {
  id: "a-clip",
  kind: "video",
  hasWords: false,
  label: "Shot a",
  source: { kind: "tool", tool: "generate_asset", input: { shot_id: "a" } },
};

function sceneTitled(title: string): Scene {
  return {
    id: "video-a-clip",
    title,
    notes: "",
    source: {
      kind: "kit",
      component: "video-clip",
      props: { assetId: "a-clip" },
    },
  };
}

const shots = [{ id: "a", name: "The ferry leaves" }];

describe("the name of a scene", () => {
  it("is the name of its shot when the lead made the scene from a clip", () => {
    expect(
      sceneNameOf({ scene: sceneTitled("Shot a"), assets: [asset], shots }),
    ).toBe("The ferry leaves");
    expect(
      sceneNameOf({
        scene: sceneTitled("Video a-clip"),
        assets: [asset],
        shots,
      }),
    ).toBe("The ferry leaves");
  });

  it("keeps a title that the person wrote, and the clip name when the shot has no name", () => {
    expect(
      sceneNameOf({ scene: sceneTitled("Dawn"), assets: [asset], shots }),
    ).toBe("Dawn");
    expect(sceneNameOf({ scene: sceneTitled("Shot a"), assets: [asset] })).toBe(
      "Shot a",
    );
  });
});
