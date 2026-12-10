import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  mediaAccess,
  redactCredential,
  type MediaAccess,
} from "@yumekit/media-access";
import { epidemicCatalog, keyVariable } from "./catalog.ts";

export type SendRequest = (request: Request) => Promise<Response>;

const missingKeyMessage =
  "Set EPIDEMIC_SOUND_MCP_KEY or configure custom-epidemic-sound in your media gateway to connect Epidemic Sound.";

function successResult(payload: Record<string, unknown>) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
    structuredContent: payload,
  };
}

function errorResult(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

async function checkConnection(options: {
  access: MediaAccess;
  sendRequest: SendRequest;
  signal: AbortSignal;
}) {
  const { access, sendRequest, signal } = options;
  const endpoint = `${access.base.replace(/\/+$/, "")}/mcp`;
  const request = new Request(endpoint, {
    method: "POST",
    headers: {
      ...access.headers,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "yumekit", version: "0.0.0" },
      },
    }),
    signal,
  });
  try {
    const response = await sendRequest(request);
    await response.body?.cancel();
    if (response.status >= 200 && response.status < 300) {
      return successResult({
        valid: true,
        message: "Epidemic Sound accepted the MCP key.",
      });
    }
    if (response.status === 401 || response.status === 403) {
      return successResult({
        valid: false,
        message:
          "Epidemic Sound rejected the key. Use an MCP Server API key from Account, API keys.",
      });
    }
    return errorResult(
      `Epidemic Sound returned HTTP ${String(response.status)}.`,
    );
  } catch (error) {
    const raw = error instanceof Error ? error.message : String(error);
    return errorResult(
      `Could not reach Epidemic Sound: ${redactCredential({
        message: raw,
        access,
        replacement: "[redacted]",
      })}`,
    );
  }
}

export function createEpidemicMediaServer(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: SendRequest;
}): McpServer {
  const server = new McpServer({
    name: "yumekit-epidemic-media",
    version: "0.0.0",
  });
  const access = mediaAccess({
    environment: options.environment,
    variable: keyVariable,
  });
  server.registerTool(
    "describe_media_server",
    {
      description:
        "Describe Epidemic Sound MCP key setup for music and sound effects.",
      annotations: { readOnlyHint: true },
    },
    () => successResult({ ...epidemicCatalog }),
  );
  server.registerTool(
    "check_key",
    {
      description:
        "Check the Epidemic Sound MCP key with a free MCP initialize request.",
    },
    async (extra) => {
      if (!access) {
        return successResult({ valid: false, message: missingKeyMessage });
      }
      return checkConnection({
        access,
        sendRequest: options.sendRequest,
        signal: extra.signal,
      });
    },
  );
  return server;
}
