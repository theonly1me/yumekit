import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { onTestFinished } from "vitest";
import { createBeatApiMediaServer } from "../createBeatApiMediaServer.ts";

export const testKey = "beatapi-placeholder";

export async function connectTestServer(options: {
  key?: string;
  environment?: NodeJS.ProcessEnv;
  respond: (request: Request) => Promise<Response>;
}) {
  const folder = await mkdtemp(join(tmpdir(), "yumekit-video-provider-"));
  onTestFinished(() => rm(folder, { recursive: true, force: true }));
  const requests: Request[] = [];
  const waits: number[] = [];
  const server = createBeatApiMediaServer({
    environment: { BEATAPI_API_KEY: options.key, ...options.environment },
    sendRequest: (request) => {
      requests.push(request.clone());
      return options.respond(request);
    },
    wait: ({ seconds }) => {
      waits.push(seconds);
      return Promise.resolve();
    },
  });
  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  onTestFinished(() => server.close());
  await client.connect(clientTransport);
  onTestFinished(() => client.close());
  const call = async (options: {
    name: string;
    arguments?: Record<string, unknown>;
  }) => CallToolResultSchema.parse(await client.callTool(options));
  const generate = (argumentsList: Record<string, unknown> = {}) =>
    call({
      name: "generate_video",
      arguments: {
        prompt: "White clouds drift past a hill.",
        output_directory: folder,
        file_stem: "clouds",
        ...argumentsList,
      },
    });
  return { folder, requests, waits, call, generate };
}
