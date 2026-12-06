import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { startHarness, type Harness } from "../testing/harnessFixture.js";

const runFile = promisify(execFile);

async function importTone(options: {
  harness: Harness;
  assetId: string;
  source: string;
}): Promise<void> {
  const path = join(options.harness.folder, "..", `${options.assetId}.wav`);
  await runFile("ffmpeg", [
    ...["-v", "error", "-f", "lavfi", "-i", options.source],
    ...["-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", path],
  ]);
  await options.harness.call({
    name: "import_asset",
    arguments: { asset_id: options.assetId, kind: "audio", source_path: path },
  });
}

async function duckedHarness(): Promise<Harness> {
  const harness = await startHarness();
  await importTone({ harness, assetId: "line", source: "sine=f=440:d=1" });
  await importTone({ harness, assetId: "bed", source: "sine=f=220:d=2" });
  await harness.call({
    name: "set_timeline",
    arguments: {
      output_id: "wide",
      tracks: [
        {
          id: "voice",
          kind: "audio",
          clips: [{ asset_id: "line", start_frame: 0, duration_frames: 30 }],
        },
        {
          id: "music",
          kind: "audio",
          clips: [{ asset_id: "bed", start_frame: 0, duration_frames: 60 }],
        },
      ],
    },
  });
  await harness.call({
    name: "set_ducking",
    arguments: { track_id: "music", under_track_id: "voice", depth_db: 12 },
  });
  return harness;
}

describe("the sound report of render_video", () => {
  it("gives the loudness of each track alone and the dip of the ducked music", async () => {
    const harness = await duckedHarness();

    const rendered = await harness.call({
      name: "render_video",
      arguments: { output_id: "wide", scale: 0.25 },
    });

    const tracks = z
      .array(
        z.object({
          track_id: z.string(),
          alone_lufs: z.number(),
          duck: z
            .object({ under_track_id: z.string(), dip_db: z.number() })
            .optional(),
        }),
      )
      .parse(rendered.data["tracks"]);
    expect(tracks.map((track) => track.track_id)).toEqual(["voice", "music"]);
    const [voice, music] = tracks;
    expect(voice?.duck).toBeUndefined();
    expect(music?.duck).toMatchObject({ under_track_id: "voice" });
    expect(music?.duck?.dip_db).toBeGreaterThan(8);
    expect(music?.duck?.dip_db).toBeLessThan(12);
    expect(music?.alone_lufs).toBeLessThan(-10);
    expect(rendered.text).toContain('"music" alone');
    expect(rendered.text).toContain('dB while "voice" speaks');
  }, 240_000);
});
