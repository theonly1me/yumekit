import type { MediaAccess } from "@yumekit/media-access";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  geminiApiUrl,
  geminiRequest,
  missingKeyMessage,
  sendToGemini,
  type SendRequest,
} from "../geminiApi.ts";
import { successResult } from "../toolResults.ts";

async function checkKey(options: {
  access: MediaAccess | undefined;
  model: string;
  sendRequest: SendRequest;
}): Promise<{ valid: boolean; message: string }> {
  if (!options.access) return { valid: false, message: missingKeyMessage };
  const source = options.access.headers["cf-aig-authorization"]
    ? "The Gemini gateway connection"
    : "GEMINI_API_KEY";
  const sent = await sendToGemini({
    sendRequest: options.sendRequest,
    request: geminiRequest({
      url: `${geminiApiUrl}/models/${encodeURIComponent(options.model)}`,
      access: options.access,
    }),
  });
  if (!sent.ok) {
    return {
      valid: false,
      message: `${source} does not work. ${sent.failure}`,
    };
  }
  return {
    valid: true,
    message: `${source} works, and the Gemini API knows the model ${options.model}.`,
  };
}

export function registerCheckKeyTool(options: {
  server: McpServer;
  access: MediaAccess | undefined;
  model: string;
  sendRequest: SendRequest;
}): void {
  options.server.registerTool(
    "check_key",
    {
      description:
        "Check GEMINI_API_KEY with one free request that reads the model facts. Returns valid and a message.",
    },
    async () => successResult(await checkKey(options)),
  );
}
