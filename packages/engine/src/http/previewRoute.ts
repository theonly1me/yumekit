import type { Exchange, Route } from "./exchange.js";
import { notFound, sendJson, type Failure } from "./responses.js";

function pageUrlOf(options: {
  exchange: Exchange;
  outputId: string;
}): string | Failure {
  const { exchange, outputId } = options;
  const { context } = exchange;
  const changeId = exchange.query.get("before");
  if (changeId === null) return context.preview.pageUrlOf(outputId);
  const steps = context.chat.stepsBeforeChange(changeId);
  if (!steps.ok) return notFound(steps.failure.message);
  return context.preview.earlierPageUrlOf({
    outputId,
    stepsBack: steps.value,
  });
}

function previewOf(exchange: Exchange): Failure | undefined {
  const { context } = exchange;
  const outputs = context.store.read().project.outputs;
  const outputId = exchange.query.get("output") ?? outputs[0]?.id;
  const output = outputs.find((candidate) => candidate.id === outputId);
  if (output === undefined) {
    return notFound("The project has no such output.");
  }
  const url = pageUrlOf({ exchange, outputId: output.id });
  if (typeof url !== "string") return url;
  sendJson({
    response: exchange.response,
    status: 200,
    body: {
      pageUrl: `${url}&parentOrigin=${encodeURIComponent(context.origin)}`,
    },
  });
  return undefined;
}

export const previewRoute: Route = {
  method: "GET",
  pattern: ["api", "preview"],
  handle: (exchange) => Promise.resolve(previewOf(exchange)),
};
