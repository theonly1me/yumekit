import { describe, expect, it } from "vitest";
import { captionPagesOf } from "./captionPagesOf.js";
import { flashOpacityOf } from "./flashOpacity.js";
import { scrollTopOf } from "./scrollTop.js";

const stops = [
  { at: 0, top: 0 },
  { at: 2, top: 1000 },
];

describe("scrollTopOf", () => {
  it("holds a stop until the next one starts, then arrives after the ease", () => {
    const at = (seconds: number) =>
      scrollTopOf({ stops, seconds, easeSeconds: 0.5, largestTop: 5000 });
    expect(at(1.9)).toBe(0);
    expect(at(2.25)).toBe(500);
    expect(at(2.5)).toBe(1000);
  });

  it("never scrolls past the end of the screenshot, so no empty band shows", () => {
    expect(
      scrollTopOf({ stops, seconds: 9, easeSeconds: 0.5, largestTop: 700 }),
    ).toBe(700);
  });
});

describe("captionPagesOf", () => {
  const words = ["One", "two", "three", "four.", "Five", "six"].map(
    (...[text, index]) => ({
      text,
      startSeconds: index,
      endSeconds: index + 0.8,
    }),
  );

  it("fills pages to the word count, breaks at a sentence end, and holds a page until the next", () => {
    const pages = captionPagesOf({ words, wordsPerPage: 3, holdSeconds: 0.5 });
    expect(
      pages.map((page) => [
        page.words.map((word) => word.text).join(" "),
        page.startSeconds,
        page.endSeconds,
      ]),
    ).toEqual([
      ["One two three", 0, 3],
      ["four.", 3, 4],
      ["Five six", 4, 6.3],
    ]);
  });
});

describe("flashOpacityOf", () => {
  const opacities = (options: { at: number; seconds: number }) =>
    [29, 30, 31, 32, 33, 34].map((frame) =>
      Number(
        flashOpacityOf({ frame, framesPerSecond: 30, ...options }).toFixed(3),
      ),
    );

  it("starts on full white at the first frame on or after its time, so no single gray frame shows", () => {
    expect(opacities({ at: 1.01, seconds: 0.05 })).toEqual([
      0, 0, 1, 0.667, 0.333, 0,
    ]);
  });

  it("fades over the frames of its length when the time is on a frame", () => {
    expect(opacities({ at: 1, seconds: 0.15 })).toEqual([
      0, 1, 0.8, 0.6, 0.4, 0.2,
    ]);
  });
});
