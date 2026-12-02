import { describe, expect, it } from "vitest";
import { takeNoteSchema } from "./takes.js";

describe("a take note on one clip", () => {
  it("keeps the clip with the range of the clip", () => {
    const note = {
      itemId: "cut",
      text: "Too fast.",
      seconds: 4,
      endSeconds: 6,
      clipId: "clip-2",
    };

    expect(takeNoteSchema.parse(note)).toEqual(note);
  });

  it("refuses a clip without the end of its range", () => {
    const parsed = takeNoteSchema.safeParse({
      itemId: "cut",
      text: "Too fast.",
      seconds: 4,
      clipId: "clip-2",
    });

    expect(parsed.success).toBe(false);
  });
});
