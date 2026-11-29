import { expect, it } from "vitest";
import { connectOpenAiMedia } from "./testing/connectOpenAiMedia.ts";

it.each([
  {
    endpoint:
      "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio/",
    url: "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio/openai/models",
    header: "cf-aig-authorization",
  },
  {
    endpoint: "https://gateway.example.org/openai_passthrough/v1/",
    url: "https://gateway.example.org/openai_passthrough/v1/models",
    header: "authorization",
  },
])(
  "checks the gateway token at $url without sending the direct key",
  async ({ endpoint, url, header }) => {
    const media = await connectOpenAiMedia({
      environment: {
        OPENAI_API_KEY: "unused-direct-key",
        YUMEKIT_MEDIA_GATEWAY_ENDPOINT: endpoint,
        YUMEKIT_MEDIA_GATEWAY_TOKEN: "fictional-token",
      },
      respond: () => Promise.resolve(Response.json({})),
    });
    const result = await media.callTool({ name: "check_key", arguments: {} });
    expect(result.structuredContent).toMatchObject({ valid: true });
    const [request] = media.requests;
    expect(request?.url).toBe(url);
    expect(request?.headers.get(header)).toBe("Bearer fictional-token");
    expect(
      request?.headers.get(
        header === "authorization" ? "cf-aig-authorization" : "authorization",
      ),
    ).toBeNull();
    expect(request?.redirect).toBe("error");
  },
);
