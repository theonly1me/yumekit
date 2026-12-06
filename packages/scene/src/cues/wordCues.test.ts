import { describe, expect, it } from "vitest";
import { wordCues } from "../index.js";

const words = [
  { text: "Write", startFrame: 0, endFrame: 9 },
  { text: "it", startFrame: 9, endFrame: 15 },
  { text: "down,", startFrame: 15, endFrame: 30 },
  { text: "once.", startFrame: 30, endFrame: 45 },
  { text: "Then", startFrame: 60, endFrame: 72 },
  { text: "write", startFrame: 72, endFrame: 81 },
  { text: "it", startFrame: 81, endFrame: 87 },
  { text: "down", startFrame: 87, endFrame: 99 },
];

const cues = wordCues({ words, framesPerSecond: 30 });

describe("wordCues", () => {
  it("gives the start of a word in seconds, ignoring case and marks", () => {
    expect(cues.at("ONCE")).toBe(1);
    expect(cues.at("down")).toBe(0.5);
  });

  it("finds a phrase of several words and its end", () => {
    expect(cues.at("it down")).toBe(0.3);
    expect(cues.at({ phrase: "write it down", edge: "end" })).toBe(1);
  });

  it("finds a later occurrence of the same phrase", () => {
    expect(cues.at({ phrase: "write it down", occurrence: 2 })).toBe(2.4);
  });

  it("adds the offset of the narration in the scene", () => {
    const shifted = wordCues({ words, framesPerSecond: 30, offsetSeconds: 4 });
    expect(shifted.at("then")).toBe(6);
    expect(shifted.words[0]?.startSeconds).toBe(4);
  });

  it("throws with the opening words when the narration lacks the phrase", () => {
    expect(() => cues.at("recipe box")).toThrow(
      'The narration does not say "recipe box". It starts: "Write it down, once.',
    );
    expect(() => cues.at({ phrase: "once", occurrence: 2 })).toThrow("2 times");
  });

  it("finds the first place at or after a time of the scene", () => {
    expect(cues.at({ phrase: "it", after: 1 })).toBe(2.7);
    expect(cues.at({ phrase: "down", after: 0.5 })).toBe(0.5);
    expect(() => cues.at({ phrase: "once", after: 1.5 })).toThrow(
      "at or after 1.5 seconds",
    );
  });

  it("matches a word with an apostrophe written with or without it", () => {
    const spoken = wordCues({
      words: [
        { text: "You're", startFrame: 0, endFrame: 6 },
        { text: "wrong.", startFrame: 6, endFrame: 15 },
        { text: "It\u2019s", startFrame: 15, endFrame: 21 },
      ],
      framesPerSecond: 30,
    });
    expect(spoken.at("youre wrong")).toBe(0);
    expect(spoken.at("you're")).toBe(0);
    expect(spoken.at("it's")).toBe(0.5);
  });
});
