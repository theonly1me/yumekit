import { describe, expect, it } from "vitest";
import { fadeEnvelopeOf } from "./fadeEnvelope.js";

const clip = {
  id: "bed",
  assetId: "music",
  startFrame: 0,
  durationFrames: 300,
  assetStartFrame: 30,
  gainDecibels: 0,
  fadeInFrames: 30,
  fadeOutFrames: 60,
};

describe("fadeEnvelopeOf", () => {
  it("rises over the fade in, holds, and falls to silence at the end of the clip", () => {
    const points = fadeEnvelopeOf({
      start: { clip, whenSeconds: 5, offsetSeconds: 1, durationSeconds: 10 },
      framesPerSecond: 30,
      volume: 0.5,
    });

    expect(points).toEqual([
      { atSeconds: 5, gain: 0 },
      { atSeconds: 6, gain: 0.5 },
      { atSeconds: 13, gain: 0.5 },
      { atSeconds: 15, gain: 0 },
    ]);
  });

  it("starts inside the fade out at the level of that moment", () => {
    const points = fadeEnvelopeOf({
      start: { clip, whenSeconds: 2, offsetSeconds: 10, durationSeconds: 1 },
      framesPerSecond: 30,
      volume: 1,
    });

    expect(points).toEqual([
      { atSeconds: 2, gain: 0.5 },
      { atSeconds: 3, gain: 0 },
    ]);
  });
});
