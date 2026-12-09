import { describe, expect, it } from "vitest";
import { splicedWordsOf } from "./splicedWords.js";

const words = {
  words: [
    { text: "Kitebird", startFrame: 0, endFrame: 15 },
    { text: "lands", startFrame: 30, endFrame: 45 },
    { text: "on", startFrame: 60, endFrame: 66 },
    { text: "water.", startFrame: 90, endFrame: 105 },
  ],
};

describe("the words of a voice after one span is replaced", () => {
  it("keeps the words before the span, drops the words in it, and moves the later words by the change in length", () => {
    const spliced = splicedWordsOf({
      words,
      startSeconds: 1,
      endSeconds: 2.5,
      patchSeconds: 0.5,
      newWords: [],
      framesPerSecond: 30,
    });

    expect(spliced.removedCount).toBe(2);
    expect(spliced.words.words).toEqual([
      { text: "Kitebird", startFrame: 0, endFrame: 15 },
      { text: "water.", startFrame: 60, endFrame: 75 },
    ]);
  });

  it("puts the new words at the start of the span", () => {
    const spliced = splicedWordsOf({
      words,
      startSeconds: 1,
      endSeconds: 2.5,
      patchSeconds: 2,
      newWords: [
        { text: "glides", start_seconds: 0.1, end_seconds: 0.9 },
        { text: "over", start_seconds: 1.2, end_seconds: 1.8 },
      ],
      framesPerSecond: 30,
    });

    expect(spliced.words.words).toEqual([
      { text: "Kitebird", startFrame: 0, endFrame: 15 },
      { text: "glides", startFrame: 33, endFrame: 57 },
      { text: "over", startFrame: 66, endFrame: 84 },
      { text: "water.", startFrame: 105, endFrame: 120 },
    ]);
  });
});
