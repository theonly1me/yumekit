import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { onTestFinished } from "vitest";
import { createElevenLabsMediaServer } from "../createElevenLabsMediaServer.ts";

export const secondsPerCharacter = 1 / 16;

export function oneSecondOfPcm(): Buffer {
  return Buffer.alloc(48_000);
}

export function timedSpeechOf(spokenText: string) {
  const characters = Array.from(spokenText);
  return {
    audio_base64: oneSecondOfPcm().toString("base64"),
    alignment: {
      characters,
      character_start_times_seconds: characters.map(
        (...[, index]) => index * secondsPerCharacter,
      ),
      character_end_times_seconds: characters.map(
        (...[, index]) => (index + 1) * secondsPerCharacter,
      ),
    },
    normalized_alignment: null,
  };
}

export const accountVoices = {
  voices: [
    { voice_id: "premadeVoice01", name: "Ledger", category: "premade" },
    { voice_id: "clonedVoice01", name: "Shop narrator", category: "cloned" },
  ],
  has_more: false,
  total_count: 2,
  next_page_token: null,
};

export async function connect(options: {
  key?: string;
  environment?: NodeJS.ProcessEnv;
  respond: (request: Request) => Response;
}) {
  const requests: Request[] = [];
  const directory = await mkdtemp(join(tmpdir(), "yumekit-elevenlabs-test-"));
  const server = createElevenLabsMediaServer({
    environment: { ELEVENLABS_API_KEY: options.key, ...options.environment },
    sendRequest: (request) => {
      requests.push(request);
      return Promise.resolve(options.respond(request));
    },
  });
  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  onTestFinished(async () => {
    await client.close();
    await server.close();
    await rm(directory, { recursive: true, force: true });
  });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  return {
    directory,
    requests,
    call: async (name: string) =>
      CallToolResultSchema.parse(
        await client.callTool({ name, arguments: {} }),
      ),
    align: async (input: Record<string, unknown>) =>
      CallToolResultSchema.parse(
        await client.callTool({ name: "align_words", arguments: input }),
      ),
    speak: async (input: Record<string, unknown> = {}) =>
      CallToolResultSchema.parse(
        await client.callTool({
          name: "generate_speech",
          arguments: {
            text: "Kitebird flies home",
            output_directory: directory,
            file_stem: "voice",
            ...input,
          },
        }),
      ),
  };
}
