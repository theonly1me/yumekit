import { describe, expect, it } from "vitest";
import { frameOfRun, pageClock } from "./playbackClock.js";

const run = { startFrame: 12, startSeconds: 10, clock: pageClock };

describe("frameOfRun", () => {
  it("holds the start frame until the heard time reaches the start of the play", () => {
    expect(frameOfRun({ run, heardSeconds: 9.9, framesPerSecond: 30 })).toBe(
      12,
    );
  });

  it("moves one frame for each frame period of heard time", () => {
    expect(frameOfRun({ run, heardSeconds: 10.25, framesPerSecond: 30 })).toBe(
      19,
    );
    expect(frameOfRun({ run, heardSeconds: 11, framesPerSecond: 30 })).toBe(42);
  });
});
