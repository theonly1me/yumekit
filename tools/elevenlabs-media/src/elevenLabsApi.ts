import type { MediaAccess } from "@yumekit/media-access";
import { getKeyUrl, keyVariable } from "./catalog.ts";
import type { Outcome } from "./results.ts";

export type SendRequest = (request: Request) => Promise<Response>;

export interface ApiOptions {
  access: MediaAccess;
  sendRequest: SendRequest;
  signal: AbortSignal;
}

export type ApiFailure =
  | { kind: "network" }
  | { kind: "http"; status: number; gateway: boolean; detail: string };

async function detailOf(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.slice(0, 300);
  } catch {
    return "";
  }
}

export async function sendToElevenLabs(
  options: ApiOptions & { path: string; body?: object; form?: FormData },
): Promise<Outcome<Response, ApiFailure>> {
  const { access, body, form } = options;
  try {
    const response = await options.sendRequest(
      new Request(`${access.base}${options.path}`, {
        headers: {
          ...access.headers,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined
          ? {}
          : { method: "POST", body: JSON.stringify(body) }),
        ...(form === undefined ? {} : { method: "POST", body: form }),
        redirect: "error",
        signal: options.signal,
      }),
    );
    if (response.ok) return { ok: true, value: response };
    return {
      ok: false,
      failure: {
        kind: "http",
        status: response.status,
        gateway: Boolean(access.headers["cf-aig-authorization"]),
        detail: await detailOf(response),
      },
    };
  } catch {
    return { ok: false, failure: { kind: "network" } };
  }
}

export function isRejectedKey(failure: ApiFailure): boolean {
  return (
    failure.kind === "http" &&
    (failure.status === 401 || failure.status === 403) &&
    !isOutOfCredits(failure)
  );
}

export function apiFailureMessage(failure: ApiFailure): string {
  if (failure.kind === "network") {
    return "Could not reach ElevenLabs. Check your connection and try again.";
  }
  const status = String(failure.status);
  if (isOutOfCredits(failure)) {
    return "The ElevenLabs credits of this plan are used up. Add credits or wait for the next period.";
  }
  if (isRejectedKey(failure)) {
    return failure.gateway
      ? `The ElevenLabs gateway returned HTTP ${status}. Check the gateway token and the stored ElevenLabs key.`
      : `ElevenLabs rejected ${keyVariable} (HTTP ${status}). Create a new key at ${getKeyUrl} and save it again.`;
  }
  if (failure.status === 429) {
    return "ElevenLabs reached its rate limit (HTTP 429). Try again later.";
  }
  return `ElevenLabs returned HTTP ${status}. ${failure.detail}`.trim();
}

export function isOutOfCredits(failure: ApiFailure): boolean {
  return failure.kind === "http" && failure.detail.includes("quota_exceeded");
}
