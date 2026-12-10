import { realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { askingAgentIds, brainAgentIds } from "@yumekit/brain";
import { z } from "zod";
import { saveAgentSetting } from "../chat/agentSetting.js";
import { readAiModels, saveAiModel } from "../chat/modelSetting.js";
import {
  readLeadAccess,
  saveLeadAccess,
} from "../chat/permissions/leadRunAccess.js";
import { aiRoles, leadAccessChoices } from "../chat/settings.js";
import type { Exchange, Route } from "../http/exchange.js";
import { readJsonBody } from "../http/readJsonBody.js";
import { sendJson } from "../http/responses.js";
import type { HomeContext } from "./homeContext.js";

type HomeExchange = Exchange<HomeContext>;

const agentBodySchema = z.strictObject({ agent: z.enum(brainAgentIds) });
const choiceText = z
  .string()
  .trim()
  .max(200)
  .nullable()
  .transform((text) => (text === null || text === "" ? undefined : text));
const modelBodySchema = z.strictObject({
  agent: z.enum(brainAgentIds),
  role: z.enum(aiRoles),
  model: choiceText,
  effort: choiceText,
});
const accessSchema = z.strictObject({ access: z.enum(leadAccessChoices) });

async function sendLeadAccessView(exchange: HomeExchange) {
  sendJson({
    response: exchange.response,
    status: 200,
    body: {
      access: await readLeadAccess(),
      askingAgents: askingAgentIds,
      home: await realpath(homedir()).catch(() => homedir()),
      folders: [],
      rules: [],
      suggestions: [],
    },
  });
  return undefined;
}

export const homeSettingsRoutes: Route<HomeContext>[] = [
  {
    method: "PUT",
    pattern: ["api", "settings", "agent"],
    handle: async (exchange) => {
      const body = await readJsonBody({
        request: exchange.request,
        schema: agentBodySchema,
      });
      if (!body.ok) return body.failure;
      const saved = await saveAgentSetting(body.value.agent);
      if (!saved.ok) {
        return {
          status: saved.failure.kind === "settings-not-valid" ? 409 : 500,
          ...saved.failure,
        };
      }
      sendJson({ response: exchange.response, status: 200, body: saved.value });
      return undefined;
    },
  },
  {
    method: "GET",
    pattern: ["api", "settings", "ai-models"],
    handle: async (exchange) => {
      const read = await readAiModels();
      if (!read.ok) {
        return {
          status: read.failure.kind === "settings-not-valid" ? 409 : 500,
          ...read.failure,
        };
      }
      sendJson({
        response: exchange.response,
        status: 200,
        body: { agents: read.value },
      });
      return undefined;
    },
  },
  {
    method: "PUT",
    pattern: ["api", "settings", "ai-models"],
    handle: async (exchange) => {
      const body = await readJsonBody({
        request: exchange.request,
        schema: modelBodySchema,
      });
      if (!body.ok) return body.failure;
      const saved = await saveAiModel(body.value);
      if (!saved.ok) {
        const status =
          saved.failure.kind === "effort-not-known"
            ? 400
            : saved.failure.kind === "settings-not-valid"
              ? 409
              : 500;
        return { status, ...saved.failure };
      }
      sendJson({ response: exchange.response, status: 200, body: saved.value });
      return undefined;
    },
  },
  {
    method: "GET",
    pattern: ["api", "lead-permissions"],
    handle: sendLeadAccessView,
  },
  {
    method: "PUT",
    pattern: ["api", "lead-permissions", "access"],
    handle: async (exchange) => {
      const body = await readJsonBody({
        request: exchange.request,
        schema: accessSchema,
      });
      if (!body.ok) return body.failure;
      const saved = await saveLeadAccess(body.value.access);
      if (!saved.ok) {
        return {
          status: saved.failure.kind === "settings-not-valid" ? 409 : 500,
          ...saved.failure,
        };
      }
      return sendLeadAccessView(exchange);
    },
  },
];
