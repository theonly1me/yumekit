import type { JsonObject } from "@yumekit/scene";
import { describe, expect, it } from "vitest";
import { mountKitScene, tallOutput } from "../../testing/mountKitScene.js";

const spoken = [
  ["Your", 0, 8],
  ["spending", 9, 20],
  ["limit", 21, 30],
  ["stops", 31, 40],
  ["every", 41, 50],
  ["call.", 51, 60],
  ["Then", 90, 99],
  ["it", 100, 104],
  ["waits.", 105, 115],
] as const;

const speech = {
  kind: "audio" as const,
  url: "speech.wav",
  durationFrames: 130,
  words: spoken.map(([text, startFrame, endFrame]) => ({
    text,
    startFrame,
    endFrame,
  })),
};

async function captionsAt(options: { style: JsonObject; frames: number[] }) {
  const { element, mounted } = await mountKitScene({
    name: "caption-words",
    durationFrames: 130,
    props: { assetId: "speech", style: options.style },
    assets: { speech },
    output: tallOutput,
  });
  const shown = [];
  for (const frame of options.frames) {
    await mounted.seek(frame);
    const caption = element.querySelector("[data-short-caption]");
    const highlighted = [
      ...element.querySelectorAll('[data-caption-word="highlight"]'),
    ].map((word) => word.textContent.trim());
    shown.push({
      text: (caption?.textContent ?? "").trim(),
      highlighted,
      bottom:
        (caption?.getBoundingClientRect().bottom ?? 0) -
        element.getBoundingClientRect().top,
      color:
        element.querySelector('[data-caption-word="highlight"]') === null
          ? undefined
          : getComputedStyle(
              element.querySelector('[data-caption-word="highlight"]') ??
                element,
            ).color,
    });
  }
  return shown;
}

describe("caption-words with a style", () => {
  it("shows one short caption at a time on the words it matches, and nothing in a long pause", async () => {
    const shown = await captionsAt({
      style: {},
      frames: [0, 25, 31, 55, 75, 95, 112],
    });

    expect(shown.map((each) => each.text)).toEqual([
      "Your spending limit",
      "Your spending limit",
      "stops every call",
      "stops every call",
      "",
      "Then it waits",
      "Then it waits",
    ]);
    expect(shown.map((each) => each.highlighted)).toEqual([
      ["Your"],
      ["limit"],
      ["stops"],
      ["call"],
      [],
      ["Then"],
      ["waits"],
    ]);
  });

  it("highlights the key words in their color wherever the voice says them", async () => {
    const shown = await captionsAt({
      style: {
        keyWords: ["Spending", "waits"],
        highlightColor: "#00ff00",
        wordsPerCaption: 2,
      },
      frames: [0, 25, 112],
    });

    expect(shown).toMatchObject([
      {
        text: "Your spending",
        highlighted: ["spending"],
        color: "rgb(0, 255, 0)",
      },
      { text: "limit stops", highlighted: [] },
      { text: "waits", highlighted: ["waits"] },
    ]);
  });

  it("keeps the caption above the safe area at the bottom, also when it is asked to sit at the very bottom", async () => {
    const heightPixels = tallOutput.heightPixels;

    const [standard, lowest, custom] = [
      await captionsAt({ style: {}, frames: [0] }),
      await captionsAt({ style: { y: 1, sizeUnits: 12 }, frames: [0] }),
      await captionsAt({ style: { y: 1, safeBottom: 0.3 }, frames: [0] }),
    ].map(([first]) => first?.bottom ?? Number.POSITIVE_INFINITY);

    expect(standard).toBeLessThanOrEqual(heightPixels * 0.85);
    expect(lowest).toBeLessThanOrEqual(heightPixels * 0.85 + 1);
    expect(lowest).toBeGreaterThan(heightPixels * 0.8);
    expect(custom).toBeLessThanOrEqual(heightPixels * 0.7 + 1);
  });
});
