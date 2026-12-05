import { mediaAccess, type MediaAccess } from "@yumekit/media-access";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { catalogOf, keyVariable } from "./catalog.ts";
import {
  apiFailureMessage,
  isRejectedKey,
  sendToElevenLabs,
  type SendRequest,
} from "./elevenLabsApi.ts";
import { errorResult, missingKeyMessage, successResult } from "./results.ts";
import { registerAlignTool } from "./align/registerAlignTool.ts";
import { registerSpeechTool } from "./speech/registerSpeechTool.ts";
import { listVoices, type Voice } from "./voices.ts";

const voiceListSeconds = 3;

function voiceListOf(options: {
  access: MediaAccess | undefined;
  sendRequest: SendRequest;
}) {
  let listed: Promise<Voice[]> | undefined;
  return (signal: AbortSignal): Promise<Voice[]> => {
    const { access } = options;
    if (!access) return Promise.resolve([]);
    listed ??= listVoices({
      access,
      sendRequest: options.sendRequest,
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(voiceListSeconds * 1000),
      ]),
    });
    return listed;
  };
}

export function createElevenLabsMediaServer(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: SendRequest;
}): McpServer {
  const server = new McpServer({
    name: "yumekit-elevenlabs-media",
    version: "0.0.0",
  });
  const access = mediaAccess({
    environment: options.environment,
    variable: keyVariable,
  });
  const { sendRequest } = options;
  const voices = voiceListOf({ access, sendRequest });
  server.registerTool(
    "describe_media_server",
    {
      description:
        "List the ElevenLabs key setup, speech models, prices, and the voices of the account, also cloned voices.",
    },
    async (extra) => successResult(catalogOf(await voices(extra.signal))),
  );
  server.registerTool(
    "check_key",
    {
      description:
        "Check the ElevenLabs API key with a free request that lists models.",
    },
    async (extra) => {
      if (!access)
        return successResult({ valid: false, message: missingKeyMessage });
      const checked = await sendToElevenLabs({
        access,
        sendRequest,
        signal: extra.signal,
        path: "/v1/models",
      });
      if (checked.ok) {
        await checked.value.body?.cancel();
        return successResult({
          valid: true,
          message: "ElevenLabs accepted the API key.",
        });
      }
      const message = apiFailureMessage(checked.failure);
      return isRejectedKey(checked.failure)
        ? successResult({ valid: false, message })
        : errorResult({ message });
    },
  );
  registerSpeechTool({ server, access, sendRequest, voices });
  registerAlignTool({ server, access, sendRequest });
  return server;
}
