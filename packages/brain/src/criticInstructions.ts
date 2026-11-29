import { critic } from "./skillText.generated.js";
import type { AgentId } from "./brainTypes.js";
import { forAdapter } from "./instructions.js";

export const criticInstructions = [
  critic,
  "You have only the review tools. You cannot run a command, read a file, or open a web page.",
].join("\n");

export function criticInstructionsOf(agentId: AgentId): string {
  return forAdapter({ agentId, text: criticInstructions });
}
