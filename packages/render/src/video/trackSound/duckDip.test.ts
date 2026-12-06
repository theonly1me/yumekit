import { describe, expect, it } from "vitest";
import { duckDipOf } from "./duckDip.js";

const sampleRate = 8000;

function filled(parts: { seconds: number; value: number }[]): Float32Array {
  return Float32Array.from(
    parts.flatMap((part) =>
      Array.from({ length: part.seconds * sampleRate }, () => part.value),
    ),
  );
}

describe("the dip of a ducked track", () => {
  it("compares the ducked and the dry track only while the key speaks", () => {
    const dip = duckDipOf({
      dry: filled([{ seconds: 1, value: 1 }]),
      ducked: filled([
        { seconds: 0.5, value: 0.5 },
        { seconds: 0.5, value: 1 },
      ]),
      key: filled([
        { seconds: 0.5, value: 0.5 },
        { seconds: 0.5, value: 0 },
      ]),
      sampleRate,
      thresholdDecibels: -40,
    });

    expect(dip).toEqual({
      dipDecibels: Math.round(20 * Math.log10(2) * 10) / 10,
      speechSeconds: 0.5,
    });
  });

  it("gives no dip when the key never passes the threshold", () => {
    const dip = duckDipOf({
      dry: filled([{ seconds: 1, value: 1 }]),
      ducked: filled([{ seconds: 1, value: 1 }]),
      key: filled([{ seconds: 1, value: 0.001 }]),
      sampleRate,
      thresholdDecibels: -40,
    });

    expect(dip).toEqual({ dipDecibels: 0, speechSeconds: 0 });
  });
});
