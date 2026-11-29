import { mediaAccess } from "@yumekit/media-access";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { catalog, keyVariable } from "./catalog.ts";
import { registerSpeechTool } from "./registerSpeechTool.ts";
import { errorResult, missingKeyMessage, successResult } from "./results.ts";
import {
  apiFailureMessage,
  checkSarvamKey,
  isRejectedKey,
  type SendRequest,
} from "./sarvamApi.ts";

export function createSarvamMediaServer(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: SendRequest;
}): McpServer {
  const server = new McpServer({
    name: "yumekit-sarvam-media",
    version: "0.0.0",
  });
  const access = mediaAccess({
    environment: options.environment,
    variable: keyVariable,
  });
  const { sendRequest } = options;
  server.registerTool(
    "describe_media_server",
    {
      description:
        "List the Sarvam AI key setup, speech models, settings, and prices.",
    },
    () => successResult(catalog),
  );
  server.registerTool(
    "check_key",
    {
      description:
        "Check the Sarvam AI API key with a free request that lists models.",
    },
    async (extra) => {
      if (!access)
        return successResult({ valid: false, message: missingKeyMessage });
      const checked = await checkSarvamKey({
        access,
        sendRequest,
        signal: extra.signal,
      });
      if (checked.ok) {
        await checked.value.body?.cancel();
        return successResult({
          valid: true,
          message: "Sarvam AI accepted the API key.",
        });
      }
      const message = apiFailureMessage(checked.failure);
      return isRejectedKey(checked.failure)
        ? successResult({ valid: false, message })
        : errorResult({ message });
    },
  );
  registerSpeechTool({ server, access, sendRequest });
  return server;
}
