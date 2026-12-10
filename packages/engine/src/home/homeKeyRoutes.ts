import {
  gatewayStatus,
  readKeyStates,
  removeKey,
  saveKey,
  type MediaTools,
} from "@yumekit/tools";
import { z } from "zod";
import { anySegment, type Exchange, type Route } from "../http/exchange.js";
import { readJsonBody } from "../http/readJsonBody.js";
import { sendJson, type Failure } from "../http/responses.js";
import type { HomeContext } from "./homeContext.js";

const keyBodySchema = z.strictObject({ value: z.string() });
const prepareBodySchema = z.strictObject({
  server: z.string().min(1),
  model: z.string().min(1).optional(),
  callId: z.string().min(1).max(200).optional(),
});

export const homeToolsUnavailable: Failure = {
  status: 500,
  kind: "media-tools-unavailable",
  message: "yumekit could not load the media tools configuration.",
};

export async function requireHomeTools(
  exchange: Exchange<HomeContext>,
): Promise<{ ok: true; tools: MediaTools } | { ok: false; failure: Failure }> {
  const tools = await exchange.context.mediaTools();
  return tools === undefined
    ? { ok: false, failure: homeToolsUnavailable }
    : { ok: true, tools };
}

export const homeKeyRoutes: Route<HomeContext>[] = [
  {
    method: "GET",
    pattern: ["api", "media-gateway"],
    handle: async (exchange) => {
      sendJson({
        response: exchange.response,
        status: 200,
        body: await gatewayStatus(),
      });
      return undefined;
    },
  },
  {
    method: "PUT",
    pattern: ["api", "keys", anySegment],
    handle: async (exchange) => {
      const [variable = ""] = exchange.parameters;
      const body = await readJsonBody({
        request: exchange.request,
        schema: keyBodySchema,
      });
      if (!body.ok) return body.failure;
      const saved = await saveKey({ variable, value: body.value.value });
      if (!saved.ok) {
        return {
          status: saved.failure.kind === "key-not-valid" ? 400 : 500,
          kind: saved.failure.kind,
          message: saved.failure.message,
        };
      }
      const [state] = await readKeyStates({ variables: [variable] });
      sendJson({
        response: exchange.response,
        status: 200,
        body: { ...state },
      });
      return undefined;
    },
  },
  {
    method: "DELETE",
    pattern: ["api", "keys", anySegment],
    handle: async (exchange) => {
      const [variable = ""] = exchange.parameters;
      const removed = await removeKey({ variable });
      if (!removed.ok) {
        return {
          status: removed.failure.kind === "key-not-valid" ? 400 : 500,
          kind: removed.failure.kind,
          message: removed.failure.message,
        };
      }
      const [state] = await readKeyStates({ variables: [variable] });
      sendJson({
        response: exchange.response,
        status: 200,
        body: { removed: removed.value.removed, ...state },
      });
      return undefined;
    },
  },
  {
    method: "POST",
    pattern: ["api", "keys", anySegment, "check"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      const [server = ""] = exchange.parameters;
      const checked = await loaded.tools.checkKey(server);
      if (!checked.ok) {
        const isMissing =
          checked.failure.kind === "server-not-found" ||
          checked.failure.kind === "no-check-key-tool";
        return {
          status: isMissing ? 404 : 502,
          kind: checked.failure.kind,
          message:
            "message" in checked.failure
              ? checked.failure.message
              : `The key check of "${checked.failure.server}" failed.`,
        };
      }
      sendJson({
        response: exchange.response,
        status: 200,
        body: { valid: checked.value.valid, message: checked.value.message },
      });
      return undefined;
    },
  },
  {
    method: "POST",
    pattern: ["api", "media", "prepare"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      const body = await readJsonBody({
        request: exchange.request,
        schema: prepareBodySchema,
      });
      if (!body.ok) return body.failure;
      const prepared = await loaded.tools.prepare({
        server: body.value.server,
        ...(body.value.model === undefined ? {} : { model: body.value.model }),
      });
      if (!prepared.ok) {
        const message =
          "message" in prepared.failure
            ? prepared.failure.message
            : "Could not prepare model.";
        return { status: 502, kind: prepared.failure.kind, message };
      }
      sendJson({
        response: exchange.response,
        status: 200,
        body: { ready: true },
      });
      return undefined;
    },
  },
];
