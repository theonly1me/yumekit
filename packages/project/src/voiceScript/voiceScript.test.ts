import { describe, expect, it } from "vitest";
import { voiceMatchesScript, voiceScriptDifferenceOf } from "../index.js";

const script = `You hillclimb your prompt 40 times.
Then 68% of the runs pass, and the rest fail.
Rock & roll is 1,250 years old.`;

describe("the words of a voice against the script", () => {
  it("matches a voice that says a number, a symbol, or a joined word in another form", () => {
    expect(
      voiceMatchesScript({
        script,
        voiceTexts: [
          "You hill climb your prompt forty times.",
          "Then sixty-eight percent of the runs pass",
          "Rock and roll is one thousand two hundred fifty years old.",
        ],
      }),
    ).toBe(true);
  });

  it("does not match a word that only starts or ends like a script word", () => {
    expect(
      voiceMatchesScript({ script, voiceTexts: ["hill climbing your prompt"] }),
    ).toBe(false);
    expect(voiceMatchesScript({ script, voiceTexts: ["ill climb"] })).toBe(
      false,
    );
  });

  it("names the words that differ, and the part of the script that the voice is closest to", () => {
    expect(
      voiceScriptDifferenceOf({
        script,
        text: "Then 70% of the runs passed, and the rest fail.",
      }),
    ).toEqual({
      onlyInVoice: ["seventy", "passed"],
      onlyInScript: ["sixty", "eight", "pass"],
      scriptPart: [
        "then",
        "sixty",
        "eight",
        "percent",
        "of",
        "the",
        "runs",
        "pass",
        "and",
        "the",
        "rest",
        "fail",
      ],
    });
  });

  it("gives no difference for a voice that matches", () => {
    expect(
      voiceScriptDifferenceOf({ script, text: "your prompt forty times" }),
    ).toBeUndefined();
  });
});
