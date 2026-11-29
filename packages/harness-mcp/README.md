# @yumekit/harness-mcp

The MCP server of the harness. Any MCP client can be the brain.

## What this package owns

- The MCP tools of document 05 that map to project edits, media jobs, and renders.
- Delivery of the [server instructions](../../skills/yumekit/references/mcp.md) over MCP.
- Assembly of the compiled story guide with current project lessons and limits.
- Critic findings, story plan updates, and the shared [placement check](../../docs/design/20-story-craft.md#current-review-decisions).
- The custom scene guide that `get_scene_guide` returns.

## Interface

```ts
function createHarnessServer(options: HarnessOptions): McpServer;

function createHarness(options: HarnessOptions): {
  tools: { name: string; description: string; inputSchema: JsonObject }[];
  call: (request: {
    name: string;
    input: JsonObject;
    onProgress?: (progress: HarnessProgress) => void;
  }) => Promise<HarnessResult>;
  close: () => Promise<void>;
};
```

`createHarness` gives the same tools as the MCP server, as functions. The engine of document 11 uses it. `createHarnessServer` is the MCP layer over the same tool table.

Each tool also has `annotations` when it has them. Each `HarnessResult` also has `mcpResult`, the result that the MCP server gives for the same call. `serverInstructions` is the instruction text of the MCP server. The `yumekit mcp` bridge uses both.

Each tool that changes the project calls `applyEdits` one time. No tool reads or writes an arbitrary file. A failure is a result with `isError: true` and `{ kind, message, hint }`. The hint says what to call or change next.

`yumekit mcp --project <folder>` in `apps/cli` serves this server over stdio.
