import { describe, expect, it } from "vitest";
import { clipIdsOn, newestLeadChangeOf } from "./changedClips.js";

const change = (options: {
  id: string;
  by: "ai" | "person";
  undone: boolean;
  clipIds?: string[];
}) => ({
  kind: "change" as const,
  summary: `Change ${options.id}`,
  undoSteps: options.undone ? 0 : 1,
  ...options,
});

describe("the newest change of the lead", () => {
  it("is the newest change of the AI that is not undone and that touched a clip", () => {
    const entries = [
      change({ id: "old", by: "ai", undone: false, clipIds: ["a"] }),
      change({ id: "mine", by: "person", undone: false, clipIds: ["b"] }),
      change({ id: "undone", by: "ai", undone: true, clipIds: ["c"] }),
      change({ id: "script", by: "ai", undone: false }),
    ];

    expect(newestLeadChangeOf(entries)?.id).toBe("old");
  });

  it("is missing when the lead changed no clip", () => {
    expect(
      newestLeadChangeOf([change({ id: "mine", by: "person", undone: false })]),
    ).toBeUndefined();
  });
});

describe("the changed clips of one output", () => {
  it("keeps the clips of this output, and a clip of an older entry with no output", () => {
    const keys = ["wide/a", "tall/a", "wide/b", "c"];

    expect(clipIdsOn({ keys, outputId: "wide" })).toEqual(["a", "b", "c"]);
    expect(clipIdsOn({ keys, outputId: "tall" })).toEqual(["a", "c"]);
  });
});
