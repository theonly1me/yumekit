import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { onTestFinished } from "vitest";
import { createDecisionServer } from "../server.ts";
import type { Provider } from "../providers.ts";

export const account = "1234567890abcdef1234567890abcdef";
const environment = {
  OPENAI_API_KEY: "first",
  TYPESAFE_API_KEY: "second",
  CLOUDFLARE_API_TOKEN: "third",
  CLOUDFLARE_ACCOUNT_ID: account,
};

export async function connectDecisionServer(options: {
  provider: Provider;
  respond: (request: Request) => Promise<Response>;
}) {
  const server = createDecisionServer({
    provider: options.provider,
    environment,
    send: options.respond,
  });
  const client = new Client({ name: "test", version: "1" });
  const [left, right] = InMemoryTransport.createLinkedPair();
  await server.connect(right);
  await client.connect(left);
  onTestFinished(async () => {
    await client.close();
    await server.close();
  });
  return client;
}
