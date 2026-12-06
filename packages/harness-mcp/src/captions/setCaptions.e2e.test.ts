import { describe, expect, it } from "vitest";
import type { Harness } from "../testing/harnessFixture.js";
import { voiceInTwoClips } from "../testing/voiceInTwoClips.js";

function wideTimeline(harness: Harness) {
  const timeline = harness.store
    .read()
    .timelines.find((each) => each.outputId === "wide");
  if (timeline === undefined) throw new Error("No wide timeline");
  return timeline;
}

describe("set_captions", () => {
  it("puts one styled caption clip on each voice clip, timed to the same frames and the same part of the voice", async () => {
    const harness = await voiceInTwoClips();

    const result = await harness.call({
      name: "set_captions",
      arguments: {
        output_id: "wide",
        style: {
          key_words: ["three"],
          highlight_color: "#00ff00",
          backing: "#000000b3",
          safe_bottom: 0.2,
        },
      },
    });

    expect(result.isError).toBe(false);
    const captions = wideTimeline(harness).tracks.at(-1);
    expect(captions).toMatchObject({
      id: "captions",
      kind: "scene",
      role: "captions",
      clips: [
        {
          sceneId: "captions-voice-wide",
          startFrame: 0,
          durationFrames: 36,
          sceneStartFrame: 0,
        },
        {
          sceneId: "captions-voice-wide",
          startFrame: 50,
          durationFrames: 36,
          sceneStartFrame: 36,
        },
      ],
    });
    const scene = harness.store
      .read()
      .scenes.find((each) => each.id === "captions-voice-wide");
    expect(scene?.source).toEqual({
      kind: "kit",
      component: "caption-words",
      props: {
        assetId: "voice",
        style: {
          keyWords: ["three"],
          highlightColor: "#00ff00",
          backing: "#000000b3",
          safeBottom: 0.2,
        },
      },
    });
  });

  it("replaces the captions of the voice when it is called again", async () => {
    const harness = await voiceInTwoClips();
    await harness.call({
      name: "set_captions",
      arguments: { output_id: "wide", style: { uppercase: true } },
    });

    await harness.call({
      name: "set_captions",
      arguments: { output_id: "wide", style: { y: 0.5 } },
    });

    const timeline = wideTimeline(harness);
    expect(timeline.tracks.map((track) => track.id)).toEqual([
      "main",
      "voice-track",
      "captions",
    ]);
    expect(timeline.tracks.at(-1)?.clips).toHaveLength(2);
    const captionScenes = harness.store
      .read()
      .scenes.filter((each) => each.id.startsWith("captions"));
    expect(captionScenes.map((each) => each.source.props)).toEqual([
      { assetId: "voice", style: { y: 0.5 } },
    ]);
  });

  it("fails with a reason when the output plays no voice with word timings or the font is not in the project", async () => {
    const harness = await voiceInTwoClips();

    const noVoice = await harness.call({
      name: "set_captions",
      arguments: { output_id: "wide", asset_id: "intro" },
    });
    const noFont = await harness.call({
      name: "set_captions",
      arguments: { output_id: "wide", style: { font: "Comic Paper" } },
    });

    expect(noVoice.data).toMatchObject({ kind: "no-voice-with-words" });
    expect(noFont.data).toMatchObject({ kind: "font-not-found" });
    expect(wideTimeline(harness).tracks).toHaveLength(2);
  });
});
