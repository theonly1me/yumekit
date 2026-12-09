import type { ProjectSnapshot } from "@yumekit/project";
import { describe, expect, it } from "vitest";
import { harnessWithThreeScenes } from "../testing/sceneClipFixture.js";

function captionStyleOn(options: {
  snapshot: ProjectSnapshot;
  outputId: string;
}): { assetId: unknown; style: unknown } | undefined {
  const timeline = options.snapshot.timelines.find(
    (each) => each.outputId === options.outputId,
  );
  const track = timeline?.tracks.find((each) => each.id === "captions");
  const [clip] = track?.kind === "scene" ? track.clips : [];
  const scene = options.snapshot.scenes.find(
    (each) => each.id === clip?.sceneId,
  );
  return scene?.source.kind === "kit"
    ? {
        assetId: scene.source.props["assetId"],
        style: scene.source.props["style"],
      }
    : undefined;
}

describe("replace_narration and the style of the captions", () => {
  it("keeps the caption style of each output on the captions of the new voice", async () => {
    const harness = await harnessWithThreeScenes({ withVoice: true });
    const script = "Meet the tea that wakes you up gently.";
    await harness.call({ name: "set_script", arguments: { script } });
    await harness.call({
      name: "set_captions",
      arguments: { output_id: "wide", style: { uppercase: true } },
    });
    await harness.call({
      name: "set_captions",
      arguments: { output_id: "tall", style: { text_color: "#ffcc00" } },
    });
    const before = harness.store.read();

    const result = await harness.call({ name: "replace_narration" });

    expect(result.isError).toBe(false);
    const after = harness.store.read();
    for (const outputId of ["wide", "tall"]) {
      const earlier = captionStyleOn({ snapshot: before, outputId });
      expect(earlier?.style).toBeTypeOf("object");
      expect(captionStyleOn({ snapshot: after, outputId })).toEqual({
        assetId: "voice",
        style: earlier?.style,
      });
    }
  });
});
