import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";
import { tiktokOutput, youtubeOutput } from "../testing/platformFixture.js";

it("rejects wrong-shape placement, timeline edits, and an existing cut before overwriting its file", async () => {
  const harness = await startHarness({
    outputs: [youtubeOutput, tiktokOutput],
  });
  const made = await harness.call({
    name: "generate_asset",
    arguments: {
      asset_id: "harbor",
      capability: "video",
      input: {
        prompt: "the harbor",
        width_pixels: 320,
        height_pixels: 180,
        duration_seconds: 1,
      },
    },
  });
  expect(made.isError).toBe(false);
  const scene = {
    scene_id: "look",
    title: "Look",
    kit_component: "video-clip",
    props: { assetId: "harbor", fit: "contain" },
  };
  expect(
    (await harness.call({ name: "put_scene", arguments: scene })).isError,
  ).toBe(false);
  const timeline = {
    output_id: "tall",
    tracks: [
      {
        id: "main",
        kind: "scene",
        clips: [
          { id: "look", scene_id: "look", start_frame: 12, duration_frames: 6 },
        ],
      },
    ],
  };
  for (const request of [
    {
      name: "place_video",
      arguments: { output_id: "tall", asset_id: "harbor", start_frame: 12 },
    },
    { name: "set_timeline", arguments: timeline },
    { name: "put_work", arguments: { scenes: [scene], timelines: [timeline] } },
  ]) {
    const answer = await harness.call(request);
    expect(answer.data).toMatchObject({ kind: "video-aspect-ratio-mismatch" });
  }
  const saved = await harness.store.applyEdits([
    {
      kind: "setTimeline",
      timeline: {
        outputId: "tall",
        tracks: [
          {
            kind: "scene",
            id: "main",
            clips: [
              {
                id: "look",
                sceneId: "look",
                startFrame: 12,
                sceneStartFrame: 0,
                durationFrames: 6,
              },
            ],
          },
        ],
      },
    },
  ]);
  expect(saved.ok).toBe(true);
  const renders = join(harness.folder, "renders");
  await mkdir(renders, { recursive: true });
  const path = join(renders, "harness-test-tiktok.mp4");
  await writeFile(path, "earlier export");
  const rendered = await harness.call({
    name: "render_video",
    arguments: { output_id: "tall" },
  });
  expect(rendered.data).toMatchObject({
    kind: "video-aspect-ratio-mismatch",
    scene_id: "look",
    frame: 12,
  });
  expect(await readFile(path, "utf8")).toBe("earlier export");
});
