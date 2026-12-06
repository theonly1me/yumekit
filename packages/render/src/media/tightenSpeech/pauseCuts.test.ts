import { describe, expect, it } from "vitest";
import { pauseCutsOf, secondsAfterCuts, silencesOf } from "./pauseCuts.js";

const log = [
  "[silencedetect @ 0x1] silence_start: 2",
  "[silencedetect @ 0x1] silence_end: 3.6 | silence_duration: 1.6",
  "[silencedetect @ 0x1] silence_start: 5",
  "[silencedetect @ 0x1] silence_end: 5.3 | silence_duration: 0.3",
  "[silencedetect @ 0x1] silence_start: 9",
].join("\n");

describe("the pauses of a voice", () => {
  it("reads each silence, and ends an open silence at the end of the file", () => {
    expect(silencesOf({ log, durationSeconds: 10 })).toEqual([
      { startSeconds: 2, endSeconds: 3.6 },
      { startSeconds: 5, endSeconds: 5.3 },
      { startSeconds: 9, endSeconds: 10 },
    ]);
  });

  it("cuts each long pause to the longest pause, with half of it kept on each side", () => {
    const cuts = pauseCutsOf({
      silences: silencesOf({ log, durationSeconds: 10 }),
      longestPauseSeconds: 0.4,
    });

    expect(cuts).toEqual([
      { startSeconds: 2.2, endSeconds: 3.4 },
      { startSeconds: 9.2, endSeconds: 9.8 },
    ]);
  });

  it("moves a time back by the cuts before it, and a time inside a cut to its start", () => {
    const cuts = [
      { startSeconds: 2, endSeconds: 3 },
      { startSeconds: 5, endSeconds: 7 },
    ];

    expect(secondsAfterCuts({ seconds: 1, cuts })).toBe(1);
    expect(secondsAfterCuts({ seconds: 4, cuts })).toBe(3);
    expect(secondsAfterCuts({ seconds: 6, cuts })).toBe(4);
    expect(secondsAfterCuts({ seconds: 8, cuts })).toBe(5);
  });
});
