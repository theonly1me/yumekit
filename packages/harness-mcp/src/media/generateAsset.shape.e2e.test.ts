import { describe, expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";
import { tiktokOutput, youtubeOutput } from "../testing/platformFixture.js";
import { generateVideo } from "../testing/videoFixture.js";

describe("the shape of a generated shot", () => {
  it("uses the only output shape when the request omits the dimensions", async () => {
    const harness = await startHarness({ outputs: [tiktokOutput] });
    const made = await generateVideo({
      harness,
      assetId: "portrait",
      seconds: 1,
    });
    expect(made.data).toMatchObject({ width_pixels: 720, height_pixels: 1280 });
    expect(harness.runRequests[0]?.input).toMatchObject({
      width_pixels: 1080,
      height_pixels: 1920,
    });
  });

  it("infers the missing dimension when every output has the same shape", async () => {
    const harness = await startHarness({ outputs: [tiktokOutput] });
    const made = await harness.call({
      name: "generate_asset",
      arguments: {
        asset_id: "speaker",
        capability: "video",
        input: { prompt: "a speaker", width_pixels: 720, duration_seconds: 1 },
      },
    });
    expect(made.isError).toBe(false);
    expect(harness.runRequests[0]?.input).toMatchObject({
      width_pixels: 720,
      height_pixels: 1280,
    });
  });

  it("asks for the target dimensions before spending on an ambiguous request", async () => {
    const harness = await startHarness({
      outputs: [youtubeOutput, tiktokOutput],
    });
    const made = await generateVideo({
      harness,
      assetId: "speaker",
      seconds: 1,
    });
    expect(made.data).toMatchObject({ kind: "video-shape-required" });
    expect(harness.runRequests).toHaveLength(0);
  });

  it("declines a landscape request before spending on a portrait-only project", async () => {
    const harness = await startHarness({ outputs: [tiktokOutput] });
    const made = await harness.call({
      name: "generate_asset",
      arguments: {
        asset_id: "speaker",
        capability: "video",
        input: {
          prompt: "a speaker",
          duration_seconds: 1,
          width_pixels: 1280,
          height_pixels: 720,
        },
      },
    });
    expect(made.data).toMatchObject({ kind: "video-shape-required" });
    expect(harness.runRequests).toHaveLength(0);
  });

  it("keeps a wrong-shape attempt out of the take and requests a fresh file on retry", async () => {
    const square = {
      id: "square",
      label: "Square",
      widthPixels: 1080,
      heightPixels: 1080,
    };
    const harness = await startHarness({ outputs: [square] });
    await harness.call({ name: "open_take", arguments: { step: "clips" } });
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const made = await harness.call({
        name: "generate_asset",
        arguments: {
          asset_id: "speaker",
          capability: "video",
          input: { prompt: "a speaker", duration_seconds: 1 },
        },
      });
      expect(made.data).toMatchObject({ kind: "video-aspect-ratio-mismatch" });
    }
    expect(harness.runRequests).toHaveLength(2);
    const { assets } = harness.store.read();
    expect(assets.map((asset) => asset.durationFrames)).toEqual([30, 30]);
    expect(new Set(assets.map((asset) => asset.file)).size).toBe(2);
    expect(assets.some((asset) => asset.id === "speaker")).toBe(false);
    expect(harness.store.read().takes.at(-1)?.items).toEqual([]);
  });
});
