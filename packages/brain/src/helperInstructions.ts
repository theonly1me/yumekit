import { helper } from "./skillText.generated.js";
import type { AgentId } from "./brainTypes.js";
import { forAdapter, lockedToolsLine } from "./instructions.js";

export const helperInstructions = [helper, lockedToolsLine].join("\n");

export function helperInstructionsOf(agentId: AgentId): string {
  return forAdapter({ agentId, text: helperInstructions });
}
