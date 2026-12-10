import { wireMediaServerOf } from "@yumekit/harness-mcp";
import { choiceCapabilities } from "@yumekit/tools";
import { z } from "zod";
import type { Route } from "../http/exchange.js";
import { wireChoicesOf } from "../http/mediaChoiceRoutes.js";
import {
  largestSpendingLimitUsd,
  limitsBodyOf,
  longestVideoLimitSeconds,
} from "../http/mediaLimitRoutes.js";
import { readJsonBody } from "../http/readJsonBody.js";
import { sendJson } from "../http/responses.js";
import type { HomeContext } from "./homeContext.js";
import { requireHomeTools } from "./homeKeyRoutes.js";

const pickBodySchema = z.union([
  z.strictObject({
    capability: z.enum(choiceCapabilities),
    server: z.string().min(1),
    model: z.string().min(1).optional(),
  }),
  z.strictObject({ capability: z.enum(choiceCapabilities) }),
]);
const limitBodySchema = z
  .strictObject({
    applies_to: z.enum(["every-project", "this-project"]),
    generated_video_seconds: z
      .number()
      .int()
      .min(0)
      .max(longestVideoLimitSeconds)
      .optional(),
    spending_usd: z.number().min(0).max(largestSpendingLimitUsd).optional(),
  })
  .refine(
    (body) =>
      body.generated_video_seconds !== undefined ||
      body.spending_usd !== undefined,
    "Give generated_video_seconds, spending_usd, or both.",
  );

export const homeMediaRoutes: Route<HomeContext>[] = [
  {
    method: "GET",
    pattern: ["api", "media-servers"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      await loaded.tools.checkKeys();
      const servers = await Promise.all(
        loaded.tools.list().map(wireMediaServerOf),
      );
      const limits = await loaded.tools.limits();
      sendJson({
        response: exchange.response,
        status: 200,
        body: {
          servers,
          failed_servers: loaded.tools.failedServers(),
          generated_video: {
            limit_seconds: limits.generatedVideoSeconds,
            used_seconds: 0,
          },
        },
      });
      return undefined;
    },
  },
  {
    method: "GET",
    pattern: ["api", "media", "choices"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      await loaded.tools.checkKeys();
      sendJson({
        response: exchange.response,
        status: 200,
        body: wireChoicesOf(await loaded.tools.choices()),
      });
      return undefined;
    },
  },
  {
    method: "PUT",
    pattern: ["api", "media", "defaults"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      const body = await readJsonBody({
        request: exchange.request,
        schema: pickBodySchema,
      });
      if (!body.ok) return body.failure;
      const pick = body.value;
      const picked = await loaded.tools.pick(
        "server" in pick
          ? {
              capability: pick.capability,
              server: pick.server,
              ...(pick.model === undefined ? {} : { model: pick.model }),
            }
          : { capability: pick.capability },
      );
      if (!picked.ok) {
        const message =
          "message" in picked.failure
            ? picked.failure.message
            : "Could not save default service.";
        return { status: 400, kind: picked.failure.kind, message };
      }
      sendJson({
        response: exchange.response,
        status: 200,
        body: wireChoicesOf(picked.value),
      });
      return undefined;
    },
  },
  {
    method: "GET",
    pattern: ["api", "media", "limits"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      const read = await loaded.tools.limitSources();
      if (!read.ok) return { status: 409, ...read.failure };
      sendJson({
        response: exchange.response,
        status: 200,
        body: limitsBodyOf(read.value),
      });
      return undefined;
    },
  },
  {
    method: "PUT",
    pattern: ["api", "media", "limits"],
    handle: async (exchange) => {
      const loaded = await requireHomeTools(exchange);
      if (!loaded.ok) return loaded.failure;
      const body = await readJsonBody({
        request: exchange.request,
        schema: limitBodySchema,
      });
      if (!body.ok) return body.failure;
      const { generated_video_seconds: seconds, spending_usd: usd } =
        body.value;
      const changed = await loaded.tools.setLimits({
        appliesTo: "every-project",
        limits: {
          ...(seconds === undefined ? {} : { generatedVideoSeconds: seconds }),
          ...(usd === undefined
            ? {}
            : { spendingUsd: Math.round(usd * 100) / 100 }),
        },
      });
      if (!changed.ok) return { status: 409, ...changed.failure };
      sendJson({
        response: exchange.response,
        status: 200,
        body: limitsBodyOf(changed.value),
      });
      return undefined;
    },
  },
];
