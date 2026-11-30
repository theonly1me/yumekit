import { mediaAccess } from "@yumekit/media-access";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerDescribeTool } from "./describe/registerDescribeTool.ts";
import { registerCheckKeyTool } from "./key/registerCheckKeyTool.ts";
import { type SendRequest } from "./sandApi.ts";
import { registerVideoTool } from "./video/registerVideoTool.ts";
import type { Wait } from "./video/runTask.ts";

export function createSandMediaServer(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: SendRequest;
  wait: Wait;
}): McpServer {
  const server = new McpServer({
    name: "yumekit-sand-media",
    version: "0.0.0",
  });
  const access = mediaAccess({
    environment: options.environment,
    variable: "SAND_API_KEY",
  });
  const { sendRequest } = options;
  registerVideoTool({ server, access, sendRequest, wait: options.wait });
  registerDescribeTool(server);
  registerCheckKeyTool({ server, access, sendRequest });
  return server;
}
