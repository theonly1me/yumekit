import { describe, expect, it } from "vitest";
import { connectTestServer, testKey } from "./testing/connectTestServer.ts";

describe("BeatAPI credentials", () => {
  it("lists both video models and guides setup without sending a keyless request", async () => {
    const server = await connectTestServer({
      respond: () => Promise.reject(new Error("Unexpected request")),
    });
    const catalog = await server.call({ name: "describe_media_server" });
    const key = await server.call({ name: "check_key" });
    expect(catalog.structuredContent).toMatchObject({
      keys: [{ variable: "BEATAPI_API_KEY" }],
      models: [
        { id: "seedance-2.5", capability: "video" },
        { id: "magi-2", capability: "video" },
      ],
    });
    expect(key.structuredContent?.["valid"]).toBe(false);
    expect(key.structuredContent?.["message"]).toContain("BEATAPI_API_KEY");
    expect((await server.generate()).isError).toBe(true);
    expect(server.requests).toHaveLength(0);
  });

  it("checks a key with an authenticated usage request", async () => {
    const server = await connectTestServer({
      key: testKey,
      respond: () =>
        Promise.resolve(
          Response.json({ data: { object: "usage", credit_balance: 0 } }),
        ),
    });
    const result = await server.call({ name: "check_key" });
    expect(result.structuredContent).toMatchObject({ valid: true });
    expect(server.requests).toHaveLength(1);
    expect(server.requests[0]?.url).toBe(
      "https://api.beatapi.io/v1/usage?period=24h",
    );
    expect(server.requests[0]?.method).toBe("GET");
    expect(server.requests[0]?.headers.get("authorization")).toBe(
      `Bearer ${testKey}`,
    );
  });
});
