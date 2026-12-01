import { describe, expect, it } from "vitest";
import { fullRequestTextOf, shownRequestTextOf } from "./requestEntryText.js";

describe("the text of a request in the chat", () => {
  it("shows the typed words of a first request, and gives the AI the lines too", () => {
    const request = { text: "A tea ad", details: "Platforms: TikTok." };

    expect(shownRequestTextOf(request)).toBe("A tea ad");
    expect(fullRequestTextOf(request)).toBe("A tea ad\nPlatforms: TikTok.");
  });

  it("uses the step name for a review and preserves the same words typed by the person", () => {
    const text = "Take 21 of the pictures: 1 to change.";
    expect(
      shownRequestTextOf({
        text,
        details:
          'The person sent take 21 ("take-21", the pictures of chapter "film"): 1 to change.',
      }),
    ).toBe("Review of the pictures: 1 to change.");
    expect(shownRequestTextOf({ text })).toBe(text);
  });

  it("hides the lines for the AI of a first request that an older engine kept in one text", () => {
    expect(
      shownRequestTextOf({
        text: "A tea ad\nWarm.\nPlatforms: TikTok.\nLength: 15 seconds.",
      }),
    ).toBe("A tea ad\nWarm.");
  });
});
