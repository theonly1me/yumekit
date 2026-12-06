import type { ChatEntry } from "./chatSchemas.js";

export function turnStatusOf(options: {
  entries: ChatEntry[];
  isRunning: boolean;
}): string {
  if (options.isRunning) return "AI is working";
  const last = options.entries.findLast((entry) => entry.kind === "answer");
  return last?.kind === "answer" &&
    last.outside === true &&
    last.state === "running"
    ? "An agent outside the editor is working"
    : "AI is idle";
}
