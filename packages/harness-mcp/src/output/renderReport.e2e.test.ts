import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { startHarness, type Harness } from "../testing/harnessFixture.js";

const runFile = promisify(execFile);

async function harnessWithMusicOnTimeline(): Promise<Harness> {
  const harness = await startHarness();
  const track = join(harness.folder, "..", "kitebird-song.wav");
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i", "sine=frequency=330:duration=1"],
    ...["-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", track],
  ]);
  await harness.call({
    name: "import_asset",
    arguments: { asset_id: "song", kind: "audio", source_path: track },
  });
  await harness.call({
    name: "put_scene",
    arguments: {
      scene_id: "title",
      title: "Title",
      kit_component: "title-card",
      props: { heading: "Kitebird" },
    },
  });
  await harness.call({
    name: "set_timeline",
    arguments: {
      output_id: "wide",
      tracks: [
        {
          id: "main",
          kind: "scene",
          clips: [{ scene_id: "title", start_frame: 0, duration_frames: 20 }],
        },
        {
          id: "music",
          kind: "audio",
          clips: [
            {
              asset_id: "song",
              start_frame: 0,
              duration_frames: 20,
              fade_out_frames: 10,
            },
          ],
        },
      ],
    },
  });
  return harness;
}

describe("the report of render_video", () => {
  it("names a used file with no origin, then lists it in credits.md once its origin is set", async () => {
    const harness = await harnessWithMusicOnTimeline();

    const first = await harness.call({
      name: "render_video",
      arguments: { output_id: "wide", scale: 0.25 },
    });
    const origin = await harness.call({
      name: "set_asset_origin",
      arguments: {
        asset_id: "song",
        origin: {
          service: "a music service",
          title: "Kitebird Song",
          creators: ["Ledgerline"],
          license: "Licensed to the person for online video",
        },
      },
    });
    const second = await harness.call({
      name: "render_video",
      arguments: { output_id: "wide", scale: 0.25 },
    });

    expect(first.data["assets_without_origin"]).toEqual(["song"]);
    expect(first.text).toContain("set_asset_origin");
    expect(origin.isError).toBe(false);
    expect(second.data["assets_without_origin"]).toEqual([]);
    const credits = await readFile(String(second.data["credits_file"]), "utf8");
    expect(credits).toContain(
      '- "Kitebird Song" by Ledgerline from a music service. License: Licensed to the person for online video.',
    );
  }, 240_000);

  it("gives the measured loudness and true peak of the file", async () => {
    const harness = await harnessWithMusicOnTimeline();

    const rendered = await harness.call({
      name: "render_video",
      arguments: { output_id: "wide", scale: 0.25 },
    });

    const loudness = rendered.data["loudness"];
    expect(Object.keys(loudness ?? {})).toEqual([
      "integrated_lufs",
      "true_peak_dbtp",
    ]);
    expect(rendered.text).toContain("LUFS integrated, true peak");
    const timeline = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });
    expect(timeline.text).toContain('"fade_out_frames":10');
  }, 240_000);
});
