import { describe, expect, it } from "vitest";
import type { AudioClip } from "../engine/snapshot.js";
import { soundStartsOf, type SoundStart } from "./soundStarts.js";

const framesPerSecond = 30;

function clipOf(place: {
  startFrame: number;
  durationFrames: number;
  assetStartFrame: number;
}): AudioClip {
  return { id: "clip", assetId: "tune", gainDecibels: 0, ...place };
}

function timesOf(starts: SoundStart[]): number[][] {
  return starts.map((start) =>
    [start.whenSeconds, start.offsetSeconds, start.durationSeconds].map(
      (seconds) => Number(seconds.toFixed(9)),
    ),
  );
}

describe("soundStartsOf", () => {
  it("starts each clip at its place on the sound clock from the start of the play", () => {
    const starts = soundStartsOf({
      clips: [
        clipOf({ startFrame: 0, durationFrames: 60, assetStartFrame: 0 }),
        clipOf({ startFrame: 45, durationFrames: 30, assetStartFrame: 15 }),
      ],
      run: { startFrame: 0, startSeconds: 10 },
      framesPerSecond,
      earliestSeconds: 9.98,
    });

    expect(timesOf(starts)).toEqual([
      [10, 0, 2],
      [11.5, 0.5, 1],
    ]);
  });

  it("joins a clip that plays at the playhead part way in, and never before the play starts", () => {
    const starts = soundStartsOf({
      clips: [
        clipOf({ startFrame: 0, durationFrames: 60, assetStartFrame: 30 }),
      ],
      run: { startFrame: 30, startSeconds: 10 },
      framesPerSecond,
      earliestSeconds: 9.98,
    });

    expect(timesOf(starts)).toEqual([[10, 2, 1]]);
  });

  it("starts a clip at the earliest time when the clock already passed its place", () => {
    const starts = soundStartsOf({
      clips: [
        clipOf({ startFrame: 0, durationFrames: 60, assetStartFrame: 0 }),
      ],
      run: { startFrame: 0, startSeconds: 10 },
      framesPerSecond,
      earliestSeconds: 10.5,
    });

    expect(timesOf(starts)).toEqual([[10.5, 0.5, 1.5]]);
  });

  it("skips a clip that ends before the playhead", () => {
    const starts = soundStartsOf({
      clips: [
        clipOf({ startFrame: 0, durationFrames: 60, assetStartFrame: 0 }),
      ],
      run: { startFrame: 90, startSeconds: 10 },
      framesPerSecond,
      earliestSeconds: 9.98,
    });

    expect(starts).toEqual([]);
  });
});
