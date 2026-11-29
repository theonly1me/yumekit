import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({ name: "decision-fixture", version: "1" });
server.registerTool(
  "classify_image",
  {
    inputSchema: {
      facts: z.string().includes("green shirt"),
      images: z.array(z.string().startsWith("/9j/")).length(2),
    },
  },
  () => ({
    content: [{ type: "text", text: "Check the shirt." }],
    structuredContent: {
      files: [],
      finding: {
        category: "clothing",
        fault_probability: 0.87,
        confidence: 0.66,
      },
    },
  }),
);
await server.connect(new StdioServerTransport());
