import { describe, expect, it } from "vitest";
import { lineTextOf } from "./stepLines.js";

describe("the current activity", () => {
  it("uses the tool name when there is no plain description", () => {
    expect(
      lineTextOf({ callId: "1", tool: "get_sound_mix", state: "running" }),
    ).toBe("get_sound_mix");
  });

  it("shows reported progress for a running tool", () => {
    expect(
      lineTextOf({
        callId: "2",
        tool: "generate_asset",
        state: "running",
        capability: "speech",
        progress: { done: 74, total: 148, message: "Getting the voice" },
      }),
    ).toBe("Getting the voice: 50 percent");
  });

  it("identifies video generation for both one clip and a batch", () => {
    for (const tool of ["generate_asset", "generate_assets"]) {
      expect(
        lineTextOf({
          callId: "video",
          tool,
          capability: "video",
          state: "running",
        }),
      ).toBe("Generating video");
    }
  });

  it("names the work when a tool has no progress message", () => {
    expect(
      lineTextOf({
        callId: "3",
        tool: "generate_asset",
        state: "running",
        capability: "speech",
      }),
    ).toBe("Recording the voice");
  });
});
