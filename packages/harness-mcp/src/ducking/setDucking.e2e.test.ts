import { describe, expect, it } from "vitest";
import { startHarness } from "../testing/harnessFixture.js";

const tune = {
  capability: "music",
  input: { prompt: "calm", duration_seconds: 1 },
};

async function harnessWithTwoAudioTracks() {
  const harness = await startHarness();
  for (const assetId of ["line", "bed"]) {
    await harness.call({
      name: "generate_asset",
      arguments: { asset_id: assetId, ...tune },
    });
  }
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
          clips: [{ asset_id: "bed", start_frame: 0, duration_frames: 30 }],
        },
      ],
    },
  });
  return harness;
}

function musicTrackOf(data: Record<string, unknown>): unknown {
  return Array.isArray(data["tracks"]) ? data["tracks"][1] : undefined;
}

describe("set_ducking", () => {
  it("marks the music to duck under the voice, shows it in get_timeline, and removes it again", async () => {
    const harness = await harnessWithTwoAudioTracks();

    const set = await harness.call({
      name: "set_ducking",
      arguments: { track_id: "music", under_track_id: "voice" },
    });
    const ducked = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });
    await harness.call({
      name: "set_ducking",
      arguments: { track_id: "music" },
    });
    const plain = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });

    expect(set.data).toMatchObject({ output_ids: ["wide"] });
    expect(musicTrackOf(ducked.data)).toMatchObject({
      id: "music",
      duck_under: "voice",
    });
    expect(musicTrackOf(plain.data)).not.toHaveProperty("duck_under");
  });

  it("refuses a voice track that does not exist", async () => {
    const harness = await harnessWithTwoAudioTracks();

    const set = await harness.call({
      name: "set_ducking",
      arguments: { track_id: "music", under_track_id: "nothing" },
    });

    expect(set.isError).toBe(true);
    expect(set.text).toContain("not-found");
  });

  it("stores the depth and the release, keeps them through set_timeline, and resets them on a call without them", async () => {
    const harness = await harnessWithTwoAudioTracks();

    await harness.call({
      name: "set_ducking",
      arguments: {
        track_id: "music",
        under_track_id: "voice",
        depth_db: 6,
        release_ms: 800,
      },
    });
    const shaped = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });
    await harness.call({
      name: "set_timeline",
      arguments: {
        output_id: "wide",
        tracks: Array.isArray(shaped.data["tracks"])
          ? shaped.data["tracks"]
          : [],
      },
    });
    const kept = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });
    await harness.call({
      name: "set_ducking",
      arguments: { track_id: "music", under_track_id: "voice" },
    });
    const reset = await harness.call({
      name: "get_timeline",
      arguments: { output_id: "wide" },
    });

    expect(musicTrackOf(shaped.data)).toMatchObject({
      duck_under: "voice",
      ducking: { depth_db: 6, release_ms: 800 },
    });
    expect(musicTrackOf(kept.data)).toMatchObject({
      ducking: { depth_db: 6, release_ms: 800 },
    });
    expect(musicTrackOf(reset.data)).toMatchObject({ duck_under: "voice" });
    expect(musicTrackOf(reset.data)).not.toHaveProperty("ducking");
  });

  it("refuses a depth past 30 dB", async () => {
    const harness = await harnessWithTwoAudioTracks();

    const set = await harness.call({
      name: "set_ducking",
      arguments: { track_id: "music", under_track_id: "voice", depth_db: 60 },
    });

    expect(set.isError).toBe(true);
  });
});
