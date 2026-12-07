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

  it("names each change with the script words before it, and keeps joined words as one", () => {
    expect(
      voiceScriptDifferenceOf({
        script,
        text: "You hill climb your prompt forty times. Then 70% of the runs passed, and the rest fail.",
      }),
    ).toEqual({
      changes: [
        {
          voiceWords: ["seventy"],
          scriptWords: ["sixty", "eight"],
          after: ["forty", "times", "then"],
        },
        {
          voiceWords: ["passed"],
          scriptWords: ["pass"],
          after: ["of", "the", "runs"],
        },
      ],
    });
  });

  it("gives no difference for a voice that matches", () => {
    expect(
      voiceScriptDifferenceOf({ script, text: "your prompt forty times" }),
    ).toBeUndefined();
  });
});
