import { describe, expect, it } from "vitest";
import { claudeArgumentsOf, mcpConfigurationOf } from "./claudeArguments.js";

const serverCommand = { command: "node", args: ["yumekit.js", "mcp"] };

describe("claudeArgumentsOf with extraMcpServers", () => {
  it("merges HTTP MCP servers into mcpConfigurationOf and allows their tools for program runs", () => {
    const config = mcpConfigurationOf({
      serverCommand,
      extraMcpServers: {
        "epidemic-sound": {
          type: "http",
          url: "https://www.epidemicsound.com/a/mcp-service/mcp",
          headers: { Authorization: "Bearer test-secret" },
        },
      },
    });
    expect(config.mcpServers["epidemic-sound"]).toEqual({
      type: "http",
      url: "https://www.epidemicsound.com/a/mcp-service/mcp",
      headers: { Authorization: "Bearer test-secret" },
    });

    const args = claudeArgumentsOf({
      request: "Find upbeat music",
      sessionId: undefined,
      instructionsFile: "/tmp/instructions.md",
      serverCommand,
      mcpConfigFile: "/tmp/mcp-config.json",
      extraServerNames: ["epidemic-sound"],
      choice: undefined,
      access: {
        kind: "program",
        readFolders: [],
        closedFolders: [],
        readOnly: { files: [], folders: [] },
        allowedRules: [],
      },
    });
    expect(args).toContain("/tmp/mcp-config.json");
    expect(args.join(" ")).not.toContain("test-secret");
    expect(args).toContain("mcp__epidemic-sound__*");
  });
});
