import { describe, expect, it } from "vitest";
import { clip, picture, startTakeHarness } from "../testing/takeHarness.js";

describe("a draft clip", { timeout: 60_000 }, () => {
  it("marks a clip made with draft as a draft, and a clip made without it as a final", async () => {
    const harness = await startTakeHarness({ approvePicturesFirst: false });
    await harness.call({
      name: "generate_assets",
      arguments: { calls: [picture("harbor")] },
    });

    await harness.call({
      name: "generate_assets",
      arguments: {
        calls: [
          { ...clip({ assetId: "harbor-draft", from: "harbor" }), draft: true },
          clip({ assetId: "harbor-final", from: "harbor" }),
        ],
      },
    });

    const assets = harness.store.read().assets;
    expect(assets.find((asset) => asset.id === "harbor-draft")?.draft).toBe(
      true,
    );
    expect(
      assets.find((asset) => asset.id === "harbor-final"),
    ).not.toHaveProperty("draft");
  });
});
