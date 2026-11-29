import type { MediaAccess } from "@yumekit/media-access";
import { z } from "zod";
import { billingUrl, keyVariable } from "./catalog.ts";
import { failureResult, type Outcome } from "./results.ts";

export type SendRequest = (request: Request) => Promise<Response>;

export interface Connection {
  access: MediaAccess;
  sendRequest: SendRequest;
  signal: AbortSignal;
}

export type ApiFailure =
  | { kind: "connection" }
  | { kind: "invalid-response" }
  | { kind: "cancelled" }
  | { kind: "http"; status: number; code: string | undefined };

const errorSchema = z.object({
  error: z.object({ code: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/) }),
});

async function jsonOf(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

export async function requestJson<Value>(options: {
  connection: Connection;
  path: string;
  schema: z.ZodType<Value>;
  body?: string | Uint8Array<ArrayBuffer>;
  headers?: Record<string, string>;
}): Promise<Outcome<Value, ApiFailure>> {
  const { connection, path, schema, body, headers } = options;
  let response: Response;
  try {
    response = await connection.sendRequest(
      new Request(`${connection.access.base}${path}`, {
        redirect: "error",
        signal: connection.signal,
        headers: { ...headers, ...connection.access.headers },
        ...(body === undefined ? {} : { method: "POST", body }),
      }),
    );
  } catch {
    return {
      ok: false,
      failure: { kind: connection.signal.aborted ? "cancelled" : "connection" },
    };
  }
  const json = await jsonOf(response);
  if (!response.ok) {
    const parsed = errorSchema.safeParse(json);
    return {
      ok: false,
      failure: {
        kind: "http",
        status: response.status,
        code: parsed.data?.error.code,
      },
    };
  }
  const parsed = schema.safeParse(json);
  return parsed.success
    ? { ok: true, value: parsed.data }
    : { ok: false, failure: { kind: "invalid-response" } };
}

export function apiFailureResult(failure: ApiFailure) {
  if (failure.kind === "connection") {
    return failureResult({
      message: "Could not reach BeatAPI. Check your connection.",
    });
  }
  if (failure.kind === "cancelled") {
    return failureResult({ message: "The BeatAPI request stopped." });
  }
  if (failure.kind === "invalid-response") {
    return failureResult({ message: "BeatAPI returned an invalid response." });
  }
  if (failure.status === 402) {
    return failureResult({
      message: `BeatAPI has too few credits. Add credits at ${billingUrl}.`,
      kind: "usage-limit-reached",
    });
  }
  if (failure.status === 429) {
    return failureResult({
      message: "BeatAPI reached its rate limit. Try again later.",
      kind: "service-quota",
    });
  }
  if (failure.status === 401) {
    return failureResult({
      message: `BeatAPI answered 401. Check ${keyVariable} and its limits in the dashboard.`,
    });
  }
  if (failure.status === 403) {
    return failureResult({
      message:
        "BeatAPI did not allow this request. Check the model access and credits for the key.",
    });
  }
  const code = failure.code === undefined ? "" : ` (${failure.code})`;
  return failureResult({
    message: `BeatAPI returned HTTP ${String(failure.status)}${code}. Check the request and try again.`,
  });
}
