import { redactCredential } from "@yumekit/media-access";
import type { MediaAccess } from "@yumekit/media-access";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SendRequest } from "./falApi.ts";
import type { Wait } from "./queue/runQueueRequest.ts";

export interface ToolOptions {
  server: McpServer;
  access: MediaAccess | undefined;
  sendRequest: SendRequest;
  wait: Wait;
}

export function withoutKey(options: {
  message: string;
  access: MediaAccess;
}): string {
  return redactCredential({
    message: options.message,
    access: options.access,
    replacement: "[FAL_KEY]",
  });
}
