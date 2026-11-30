import type { MediaAccess } from "@yumekit/media-access";
import { z } from "zod";
import { getKeyUrl, keyVariable } from "./catalog.ts";
import { type Outcome } from "./results.ts";

const audioResponse = z.object({ audios: z.tuple([z.base64()]) });

export type SendRequest = (request: Request) => Promise<Response>;

interface ApiOptions {
  access: MediaAccess;
  sendRequest: SendRequest;
  signal: AbortSignal;
}

type ApiFailure =
  { kind: "network" } | { kind: "http"; status: number; gateway: boolean };

async function sendToSarvam(
  options: ApiOptions & {
    path: string;
    body?: object;
  },
): Promise<Outcome<Response, ApiFailure>> {
  try {
    const response = await options.sendRequest(
      new Request(`${options.access.base}${options.path}`, {
        headers: {
          ...options.access.headers,
          ...(options.body === undefined
            ? {}
            : { "Content-Type": "application/json" }),
        },
        ...(options.body === undefined
          ? {}
          : { method: "POST", body: JSON.stringify(options.body) }),
        redirect: "error",
        signal: options.signal,
      }),
    );
    if (!response.ok) {
      return {
        ok: false,
        failure: {
          kind: "http",
          status: response.status,
          gateway: Boolean(options.access.headers["cf-aig-authorization"]),
        },
      };
    }
    return { ok: true, value: response };
  } catch {
    return { ok: false, failure: { kind: "network" } };
  }
}

export function isRejectedKey(failure: ApiFailure): boolean {
  return (
    failure.kind === "http" &&
    (failure.status === 401 || failure.status === 403)
  );
}

export function apiFailureMessage(failure: ApiFailure): string {
  if (failure.kind === "network") {
    return "Could not reach Sarvam AI. Check your connection and try again.";
  }
  if (isRejectedKey(failure)) {
    if (failure.gateway)
      return `The Sarvam gateway returned HTTP ${String(failure.status)}. Check the gateway token and the stored Sarvam key.`;
    return `Sarvam AI rejected ${keyVariable} (HTTP ${String(failure.status)}). Create a new key at ${getKeyUrl} and save it again.`;
  }
  if (failure.status === 402) {
    return "Sarvam AI credits are exhausted. Add credits in the Sarvam AI dashboard.";
  }
  if (failure.status === 429) {
    return "Sarvam AI reached its rate limit (HTTP 429). Try again later.";
  }
  return `Sarvam AI returned HTTP ${String(failure.status)}. Check the request settings and try again.`;
}

export function checkSarvamKey(options: ApiOptions) {
  return sendToSarvam({ ...options, path: "/v2/models" });
}

export async function synthesizeSpeech(
  options: ApiOptions & {
    body: object;
  },
): Promise<Outcome<Buffer, ApiFailure | { kind: "invalid-audio" }>> {
  const sent = await sendToSarvam({ ...options, path: "/text-to-speech" });
  if (!sent.ok) return sent;

  try {
    const response: unknown = await sent.value.json();
    const parsed = audioResponse.safeParse(response);
    if (parsed.success) {
      return { ok: true, value: Buffer.from(parsed.data.audios[0], "base64") };
    }
  } catch {
    return { ok: false, failure: { kind: "invalid-audio" } };
  }
  return { ok: false, failure: { kind: "invalid-audio" } };
}
