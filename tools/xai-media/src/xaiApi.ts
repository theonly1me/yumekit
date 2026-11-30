import type { MediaAccess } from "@yumekit/media-access";
import type { z } from "zod";
import type { Outcome } from "./results.ts";
import { failureResult } from "./results.ts";

export type SendRequest = (request: Request) => Promise<Response>;
type ApiFailure = { kind: "unconfirmed" } | { kind: "http"; status: number };

export interface Connection {
  access: MediaAccess;
  sendRequest: SendRequest;
  signal: AbortSignal;
}

export async function requestJson<Value>(options: {
  connection: Connection;
  path: string;
  schema: z.ZodType<Value>;
  body?: string;
}): Promise<Outcome<Value, ApiFailure>> {
  const { connection, path, schema, body } = options;
  try {
    const response = await connection.sendRequest(
      new Request(connection.access.base + path.replace(/^\/v1(?=\/)/, ""), {
        redirect: "error",
        signal: connection.signal,
        headers: {
          ...connection.access.headers,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { method: "POST", body }),
      }),
    );
    if (!response.ok)
      return { ok: false, failure: { kind: "http", status: response.status } };
    const data = schema.safeParse(await response.json());
    if (data.success) return { ok: true, value: data.data };
    return { ok: false, failure: { kind: "unconfirmed" } };
  } catch {
    return { ok: false, failure: { kind: "unconfirmed" } };
  }
}

export function apiFailureResult(failure: ApiFailure) {
  if (failure.kind === "unconfirmed") {
    return failureResult({
      message:
        "Could not confirm the xAI response. Check your connection and try again.",
    });
  }
  if (failure.status === 401 || failure.status === 403) {
    return failureResult({
      message:
        "xAI refused the request. Check the configured credentials, model access, and billing.",
    });
  }
  if (failure.status === 402) {
    return failureResult({
      message: "Check the balance in the xAI Console.",
      kind: "usage-limit-reached",
    });
  }
  if (failure.status === 429) {
    return failureResult({
      message: "xAI reached its rate limit. Try again later.",
      kind: "service-quota",
    });
  }
  return failureResult({
    message: `xAI returned HTTP ${String(failure.status)}. Check the request and try again.`,
  });
}
