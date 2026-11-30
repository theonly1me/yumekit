import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { descriptionOf, providers, type Provider } from "./providers.ts";
import { answerOf } from "./answers.ts";
import { inputSchema, requestOf } from "./payload.ts";

function failure(message: string) {
  return { isError: true, content: [{ type: "text" as const, text: message }] };
}
export function createDecisionServer(options: {
  provider: Provider;
  environment: NodeJS.ProcessEnv;
  send: (request: Request) => Promise<Response>;
}) {
  const { provider } = options;
  const server = new McpServer({
    name: `yumekit-${provider}-decisions`,
    version: "0.0.0",
  });
  const description = descriptionOf(provider);
  server.registerTool(
    "describe_media_server",
    { description: "Describe the decision model and its credentials." },
    () => ({
      structuredContent: description,
      content: [{ type: "text", text: JSON.stringify(description) }],
    }),
  );
  server.registerTool(
    "classify_image",
    {
      description:
        "Classify a visible fault in a review picture using the supplied facts and optional reference.",
      inputSchema,
    },
    async (input) => {
      const request = requestOf({ ...options, input });
      if (typeof request === "string") return failure(request);
      let data: unknown;
      try {
        const response = await options.send(request);
        if (!response.ok) {
          await response.body?.cancel();
          return failure(
            `${description.label} returned HTTP ${String(response.status)}.`,
          );
        }
        data = await response.json();
      } catch {
        return failure(`Could not read a decision from ${description.label}.`);
      }
      const answer = answerOf({ provider, data });
      if (!answer)
        return failure(
          `${description.label} did not return a valid image finding.`,
        );
      const result = {
        files: [],
        finding: answer.finding,
        cost_usd:
          (answer.tokens * providers[provider].usdPerMillion) / 1_000_000,
        cost_is_estimate: true,
      };
      return {
        structuredContent: result,
        content: [{ type: "text", text: JSON.stringify(answer.finding) }],
      };
    },
  );
  return server;
}
