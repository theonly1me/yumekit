import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { onTestFinished } from "vitest";
import { createSarvamMediaServer } from "../createSarvamMediaServer.ts";

export const hindiText = "नमस्ते दुनिया।";

export function oneSecondOfAudio(): Buffer {
  const byteRate = 16_000;
  const bytes = Buffer.alloc(44 + byteRate);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8_000, 24);
  bytes.writeUInt32LE(byteRate, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(byteRate, 40);
  return bytes;
}

export async function connect(options: {
  key?: string;
  environment?: NodeJS.ProcessEnv;
  respond: (request: Request) => Response;
}) {
  const requests: Request[] = [];
  const directory = await mkdtemp(join(tmpdir(), "yumekit-sarvam-test-"));
  const server = createSarvamMediaServer({
    environment: { SARVAM_API_KEY: options.key, ...options.environment },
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
    speak: async (input: Record<string, unknown> = {}) =>
      CallToolResultSchema.parse(
        await client.callTool({
          name: "generate_speech",
          arguments: {
            text: hindiText,
            output_directory: directory,
            file_stem: "voice",
            ...input,
          },
        }),
      ),
  };
}
