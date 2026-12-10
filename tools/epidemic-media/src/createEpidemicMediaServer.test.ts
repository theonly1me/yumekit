import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createEpidemicMediaServer } from "./createEpidemicMediaServer.ts";

async function connectClient(options: {
  environment: NodeJS.ProcessEnv;
  sendRequest: (request: Request) => Promise<Response>;
}) {
  const server = createEpidemicMediaServer(options);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  return {
    client,
    close: async () => {
      await Promise.all([client.close(), server.close()]);
    },
  };
}

describe("createEpidemicMediaServer", () => {
  it("describes the EPIDEMIC_SOUND_MCP_KEY setup with no network call", async () => {
    let called = false;
    const { client, close } = await connectClient({
      environment: {},
      sendRequest: () => {
        called = true;
        return Promise.resolve(new Response("{}"));
      },
    });
    try {
      const result = await client.callTool({
        name: "describe_media_server",
        arguments: {},
      });
      expect(called).toBe(false);
      expect(result.structuredContent).toMatchObject({
        label: "Epidemic Sound",
        runs: "hosted",
        keys: [{ variable: "EPIDEMIC_SOUND_MCP_KEY" }],
        models: [],
      });
    } finally {
      await close();
    }
  });

  it("checks a direct Epidemic Sound MCP key via POST /mcp initialize", async () => {
    let seenUrl = "";
    let seenAuth = "";
    const { client, close } = await connectClient({
      environment: { EPIDEMIC_SOUND_MCP_KEY: "epidemic_live_test" },
      sendRequest: (request) => {
        seenUrl = request.url;
        seenAuth = request.headers.get("authorization") ?? "";
        return Promise.resolve(
          new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }), {
            status: 200,
          }),
        );
      },
    });
    try {
      const result = await client.callTool({
        name: "check_key",
        arguments: {},
      });
      expect(seenUrl).toBe("https://www.epidemicsound.com/a/mcp-service/mcp");
      expect(seenAuth).toBe("Bearer epidemic_live_test");
      expect(result.structuredContent).toEqual({
        valid: true,
        message: "Epidemic Sound accepted the MCP key.",
      });
    } finally {
      await close();
    }
  });

  it("routes check_key through Cloudflare AI Gateway custom-epidemic-sound when gateway is set", async () => {
    let seenUrl = "";
    let seenHeader = "";
    const { client, close } = await connectClient({
      environment: {
        YUMEKIT_MEDIA_GATEWAY_ENDPOINT:
          "https://gateway.ai.cloudflare.com/v1/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/test-gw",
        YUMEKIT_MEDIA_GATEWAY_TOKEN: "gw-secret",
      },
      sendRequest: (request) => {
        seenUrl = request.url;
        seenHeader = request.headers.get("cf-aig-authorization") ?? "";
        return Promise.resolve(new Response("{}", { status: 401 }));
      },
    });
    try {
      const result = await client.callTool({
        name: "check_key",
        arguments: {},
      });
      expect(seenUrl).toBe(
        "https://gateway.ai.cloudflare.com/v1/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/test-gw/custom-epidemic-sound/mcp",
      );
      expect(seenHeader).toBe("Bearer gw-secret");
      expect(result.structuredContent).toMatchObject({ valid: false });
    } finally {
      await close();
    }
  });
});
