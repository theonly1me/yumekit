import { expect, it, vi } from "vitest";
import { gatewaySetting, requestGateway, saveKey } from "../index.js";
import { useTemporaryKeyFolder } from "./testing/keyFolder.js";

const endpoint =
  "https://gateway.ai.cloudflare.com/v1/0123456789abcdef0123456789abcdef/studio";
async function connect() {
  await useTemporaryKeyFolder();
  await saveKey({
    variable: gatewaySetting,
    value: JSON.stringify({ endpoint, token: "example-token" }),
  });
}

it.each(["anthropic", "custom-new-provider"])(
  "uses the stored key alias for %s after approval",
  async (provider) => {
    await connect();
    const calls: Request[] = [];
    const result = await requestGateway({
      request: {
        provider,
        path: "/v1/messages",
        alias: "team",
        body: { model: "example" },
      },
      confirm: (detail) =>
        Promise.resolve(
          detail.includes(provider) && detail.includes("example"),
        ),
      send: (request) => {
        calls.push(request);
        return Promise.resolve(Response.json({ answer: "ok" }));
      },
    });
    expect(result.ok).toBe(true);
    const [request] = calls;
    expect(request?.url).toBe(endpoint + "/" + provider + "/v1/messages");
    expect(request?.headers.get("cf-aig-byok-alias")).toBe("team");
    expect(request?.headers.get("cf-aig-authorization")).toBe(
      "Bearer example-token",
    );
    expect(request?.headers.get("anthropic-version")).toBe(
      provider === "anthropic" ? "2023-06-01" : null,
    );
    expect(request?.headers.has("x-api-key")).toBe(false);
    expect(request?.redirect).toBe("error");
  },
);

it("requires fresh approval for each unpriced request and refuses a path outside the provider", async () => {
  await connect();
  const confirm = vi.fn().mockResolvedValue(false);
  const send = vi.fn();
  const request = { provider: "anthropic", path: "v1/messages" };
  for (const path of [
    "../openai/models",
    "%2e%2e/openai/models",
    "https://other.example/path",
    request.path,
    request.path,
  ]) {
    expect(
      (await requestGateway({ request: { ...request, path }, confirm, send }))
        .ok,
    ).toBe(false);
  }
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(send).not.toHaveBeenCalled();
});
