import { describe, expect, it } from "vitest";
import { connectTestServer, testKey } from "./testing/connectTestServer.ts";

describe("xAI credentials", () => {
  it("lists both Grok video models when the xAI key is missing", async () => {
    const server = await connectTestServer({
      respond: () => Promise.reject(new Error("Unexpected request")),
    });
    const catalog = await server.call({ name: "describe_media_server" });
    expect(catalog.structuredContent).toMatchObject({
      keys: [{ variable: "XAI_API_KEY" }],
      models: [
        {
          id: "grok-imagine-video-1.5",
          accepts: ["first_frame", "last_frame", "reference_images"],
        },
        { id: "grok-imagine-video-1.5-lite", accepts: ["first_frame"] },
      ],
    });
    expect(
      (await server.call({ name: "check_key" })).structuredContent,
    ).toMatchObject({ valid: false });
    expect((await server.generate()).isError).toBe(true);
    expect(server.requests).toHaveLength(0);
  });

  it("checks the key with the xAI video model list", async () => {
    const server = await connectTestServer({
      key: testKey,
      respond: () =>
        Promise.resolve(
          Response.json({ models: [{ id: "grok-imagine-video-1.5" }] }),
        ),
    });
    expect(
      (await server.call({ name: "check_key" })).structuredContent,
    ).toMatchObject({ valid: true });
    expect(server.requests).toHaveLength(1);
    expect(server.requests[0]?.url).toBe(
      "https://api.x.ai/v1/video-generation-models",
    );
    expect(server.requests[0]?.method).toBe("GET");
    expect(server.requests[0]?.headers.get("authorization")).toBe(
      `Bearer ${testKey}`,
    );
  });
});
