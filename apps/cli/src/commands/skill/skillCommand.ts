import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { failed, usageError, type CommandResult } from "../../commandResult.js";
import { skillFileFrom } from "./skillFile.js";

export async function skillCommand(args: string[]): Promise<CommandResult> {
  if (args.length > 0) return usageError("skill takes no arguments.");
  const file = await skillFileFrom(dirname(fileURLToPath(import.meta.url)));
  if (file === undefined) {
    return failed("This install of yumekit has no skills/yumekit/SKILL.md.");
  }
  return {
    kind: "done",
    output: `${file}\nGive this file to your agent, or copy its folder into the skills folder of your agent. The guides that it links are in the references folder next to it.\n`,
  };
}
