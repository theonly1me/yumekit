import { z } from "zod";
import type { Outcome } from "../types.js";
import { readGateway } from "./gateway.js";
import { readKeyFile } from "./keyFile.js";
import { resolveSecret } from "./resolveSecret.js";

export const gatewayRequestSchema = z.object({
  provider: z.string().regex(/^[a-z0-9][a-z0-9-]{0,95}$/),
  path: z.string().min(1).max(2048),
  method: z.enum(["GET", "POST"]).default("POST"),
  alias: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{1,128}$/)
    .optional(),
  body: z.json().optional(),
});

type ProviderRequest = z.input<typeof gatewayRequestSchema>;
export type ConfirmGatewayRequest = (detail: string) => Promise<boolean>;

const maximumBytes = 2 * 1024 * 1024;

async function responseBody(
  response: Response,
): Promise<Outcome<string, string>> {
  const reader = response.body?.getReader();
  if (!reader) return { ok: true, value: "" };
  const parts: Buffer[] = [];
  let length = 0;
  for (;;) {
    const next = await reader.read();
    if (next.done) break;
    const bytes: unknown = next.value;
    if (!(bytes instanceof Uint8Array))
      throw new Error("Expected response bytes.");
    length += bytes.byteLength;
    if (length > maximumBytes) {
      await reader.cancel();
      return {
        ok: false,
        failure:
          "The gateway response exceeds 2 MiB. Use a media tool for large files.",
      };
    }
    parts.push(Buffer.from(bytes));
  }
  const type = response.headers.get("content-type") ?? "";
  const bytes = Buffer.concat(parts);
  return {
    ok: true,
    value: /json|text|xml/i.test(type)
      ? bytes.toString("utf8")
      : bytes.toString("base64"),
  };
}

export async function requestGateway(options: {
  request: ProviderRequest;
  confirm: ConfirmGatewayRequest;
  send?: (request: Request) => Promise<Response>;
}): Promise<Outcome<{ contentType: string; content: string }, string>> {
  const parsed = gatewayRequestSchema.safeParse(options.request);
  if (!parsed.success)
    return {
      ok: false,
      failure: "Check the provider slug, key alias, method, and relative path.",
    };
  const { provider, method, path, alias, body } = parsed.data;
  const route = path.replace(/^\//, "");
  const pathname = route.split("?")[0] ?? "";
  if (
    !/^[a-zA-Z0-9_:@/.~-]+$/.test(pathname) ||
    pathname
      .split("/")
      .some((part) => part === "." || part === ".." || part === "") ||
    /[#\\\s]/.test(route)
  )
    return { ok: false, failure: "Use a relative provider API path." };
  if (method === "GET" && body !== undefined)
    return { ok: false, failure: "A GET request cannot have a body." };
  const json = body === undefined ? undefined : JSON.stringify(body);
  if (json && Buffer.byteLength(json) > maximumBytes)
    return { ok: false, failure: "The gateway request body exceeds 2 MiB." };
  const file = await readKeyFile();
  const gateway = file.ok ? readGateway(file.value) : undefined;
  if (
    gateway?.kind !== "gateway" ||
    gateway.url.hostname !== "gateway.ai.cloudflare.com"
  )
    return {
      ok: false,
      failure:
        "Connect a Cloudflare AI Gateway in Settings to use provider routes.",
    };
  const target =
    gateway.url.href.replace(/\/$/, "") + "/" + provider + "/" + route;
  const model = z.object({ model: z.string() }).safeParse(body).data?.model;
  const detail = [
    method + " " + target,
    alias ? "Key alias: " + alias : "",
    model ? "Model: " + model : "",
    "The provider can charge for this request. Its price is unknown.",
  ]
    .filter(Boolean)
    .join("\n");
  if (!(await options.confirm(detail)))
    return {
      ok: false,
      failure: "The person did not approve this unpriced gateway request.",
    };
  const token = await resolveSecret(gateway.token);
  if (!token.ok) return token;
  try {
    const send = options.send ?? fetch;
    const response = await send(
      new Request(target, {
        method,
        redirect: "error",
        signal: AbortSignal.timeout(120_000),
        headers: {
          "cf-aig-authorization": "Bearer " + token.value,
          ...(alias ? { "cf-aig-byok-alias": alias } : {}),
          ...(provider === "anthropic"
            ? { "anthropic-version": "2023-06-01" }
            : {}),
          ...(json === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(json === undefined ? {} : { body: json }),
      }),
    );
    if (!response.ok) {
      await response.body?.cancel();
      return {
        ok: false,
        failure:
          "The gateway returned HTTP " +
          String(response.status) +
          " for " +
          provider +
          ". Check the route, stored provider key, and model access in the gateway.",
      };
    }
    const content = await responseBody(response);
    if (!content.ok) return content;
    return {
      ok: true,
      value: {
        contentType:
          response.headers.get("content-type") ?? "application/octet-stream",
        content: content.value.replaceAll(token.value, "[gateway token]"),
      },
    };
  } catch {
    return {
      ok: false,
      failure:
        "The gateway request did not complete. Check its request log before retrying.",
    };
  }
}
