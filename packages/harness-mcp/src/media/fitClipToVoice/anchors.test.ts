import { describe, expect, it } from "vitest";
import { fitPlanOf, sharedWordAnchorsOf } from "./anchors.js";

function words(...timed: [string, number][]) {
  return timed.map(([text, startSeconds]) => ({ text, startSeconds }));
}

describe("the anchors of a clip on a voice", () => {
  it("pairs the words that the clip and the voice share, in order, and skips the others", () => {
    expect(
      sharedWordAnchorsOf({
        clipWords: words(
          ["So,", 0.5],
          ["um", 0.9],
          ["don't", 1.2],
          ["ship", 1.6],
        ),
        voiceWords: words(
          ["So", 2],
          ["don't", 2.4],
          ["ever", 2.6],
          ["ship", 3],
        ),
      }),
    ).toEqual([
      { clipSeconds: 0.5, voiceSeconds: 2 },
      { clipSeconds: 1.2, voiceSeconds: 2.4 },
      { clipSeconds: 1.6, voiceSeconds: 3 },
    ]);
  });

  it("plays the clip at its own speed before the first anchor and after the last, stretches each part between, and cuts a pause that would run too fast", () => {
    expect(
      fitPlanOf({
        anchors: [
          { clipSeconds: 1, voiceSeconds: 3 },
          { clipSeconds: 2, voiceSeconds: 5 },
          { clipSeconds: 4, voiceSeconds: 5.75 },
        ],
        clipSeconds: 5,
      }),
    ).toEqual({
      spans: [
        { fromSeconds: 0, toSeconds: 1, outSeconds: 1 },
        { fromSeconds: 1, toSeconds: 2, outSeconds: 2 },
        { fromSeconds: 3.25, toSeconds: 4, outSeconds: 0.75 },
        { fromSeconds: 4, toSeconds: 5, outSeconds: 1 },
      ],
      voiceStartSeconds: 2,
      slowestRate: 0.5,
      fastestRate: 1,
      anchorCount: 3,
      cutCount: 1,
      slowVoiceSeconds: [3],
    });
  });

  it("cuts the start of the clip when the first anchor comes earlier in the voice than in the clip", () => {
    const plan = fitPlanOf({
      anchors: [
        { clipSeconds: 2, voiceSeconds: 0.5 },
        { clipSeconds: 3, voiceSeconds: 1.5 },
      ],
      clipSeconds: 3,
    });

    expect(plan?.spans[0]).toEqual({
      fromSeconds: 1.5,
      toSeconds: 2,
      outSeconds: 0.5,
    });
    expect(plan?.voiceStartSeconds).toBe(0);
  });

  it("drops an anchor that goes back in time or sits too close, and needs two anchors", () => {
    expect(
      fitPlanOf({
        anchors: [
          { clipSeconds: 1, voiceSeconds: 1 },
          { clipSeconds: 1.1, voiceSeconds: 1.1 },
          { clipSeconds: 2, voiceSeconds: 0.5 },
        ],
        clipSeconds: 3,
      }),
    ).toBeUndefined();
  });
});
