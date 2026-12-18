import { describe, expect, it } from "vitest";
import { leadInstructionsOf } from "./leadInstructions.js";

describe("the instructions of the lead", () => {
  it("tell the lead what it may now do only when it runs with the tools of its program", () => {
    const open = leadInstructionsOf({
      agentId: "claude-code",
      access: {
        kind: "program",
        readFolders: [],
        closedFolders: ["/Users/maya/.config/yumekit"],
        readOnly: { files: [], folders: [] },
        allowedRules: [],
      },
    });
    const locked = leadInstructionsOf({
      agentId: "claude-code",
      access: { kind: "yumekit-only" },
    });

    expect(open).toContain("call import_asset");
    expect(open).toContain("the person gets a card in the chat to allow it");
    expect(open).not.toContain("You have only the yumekit tools.");
    expect(locked).toContain("You have only the yumekit tools.");
    expect(locked).not.toContain("call import_asset");
  });

  it("names the real top-bar controls and Ready video card so the lead never tells the person to open the editor", () => {
    const locked = leadInstructionsOf({
      agentId: "claude-code",
      access: { kind: "yumekit-only" },
    });

    expect(locked).toContain("Board");
    expect(locked).toContain("Cut");
    expect(locked).toContain("Export");
    expect(locked).toContain("Settings");
    expect(locked).toContain("Ready video card");
    expect(locked).toContain('Never tell the person to open "the editor"');
  });
});
