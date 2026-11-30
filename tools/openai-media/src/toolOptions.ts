import type { MediaAccess } from "@yumekit/media-access";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SendRequest } from "./openAiApi.ts";

export interface ToolOptions {
  server: McpServer;
  access: MediaAccess | undefined;
  model: string;
  sendRequest: SendRequest;
}
