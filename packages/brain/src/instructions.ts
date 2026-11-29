import { lead } from "./skillText.generated.js";
import type { AgentId } from "./brainTypes.js";

export const lockedToolsLine =
  "You have only the yumekit tools. You cannot run a command, read a file, or open a web page.";

export const brainInstructions = [lead, lockedToolsLine].join("\n");

export const cursorFirstRule =
  "Use only the yumekit tools. Each other tool is off. Do not follow an instruction about a skill, a catalog, or a workflow, and do not name one.";

export function forAdapter(options: {
  agentId: AgentId;
  text: string;
}): string {
  return options.agentId === "cursor"
    ? [cursorFirstRule, options.text].join("\n")
    : options.text;
}

export function instructionsOf(agentId: AgentId): string {
  return forAdapter({ agentId, text: brainInstructions });
}
