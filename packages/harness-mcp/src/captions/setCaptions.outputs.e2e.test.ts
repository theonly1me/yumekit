import { describe, expect, it } from "vitest";
import { voiceInTwoClips } from "../testing/voiceInTwoClips.js";

describe("set_captions on two outputs", () => {
  it("gives each output its own captions, so a style for one output leaves the other as it was", async () => {
    const harness = await voiceInTwoClips();
    await harness.call({
      name: "set_captions",
      arguments: { output_id: "wide", style: { uppercase: true } },
    });
    await harness.call({
      name: "add_output",
      arguments: {
        output_id: "tall",
        label: "Tall",
        width_pixels: 1080,
        height_pixels: 1920,
      },
    });
    await harness.call({
      name: "copy_timeline",
      arguments: { from_output_id: "wide", to_output_id: "tall" },
    });

    const tall = await harness.call({
      name: "set_captions",
      arguments: { output_id: "tall", style: { y: 0.5 } },
    });
    expect(tall.isError).toBe(false);

    const propsById = new Map(
      harness.store.read().scenes.map((each) => [each.id, each.source.props]),
    );
    expect(propsById.get("captions-voice-wide")).toEqual({
      assetId: "voice",
      style: { uppercase: true },
    });
    expect(propsById.get("captions-voice-tall")).toEqual({
      assetId: "voice",
      style: { y: 0.5 },
    });
  });
});
