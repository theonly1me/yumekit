import { voiceScriptDifferenceOf } from "@yumekit/project";
import type { HarnessFailure } from "../results.js";

export function scriptLinesOf(script: string): string[] {
  return script
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

function quotedOf(words: string[]): string {
  return words.length === 0
    ? "nothing"
    : words.map((word) => `"${word}"`).join(", ");
}

export function notInScriptFailureOf(options: {
  script: string;
  text: string | undefined;
}): HarnessFailure | undefined {
  const { script, text } = options;
  if (text === undefined || scriptLinesOf(script).length === 0) {
    return undefined;
  }
  const difference = voiceScriptDifferenceOf({ script, text });
  if (difference === undefined) return undefined;
  return {
    kind: "text-not-in-the-script",
    message: `The voice text is not in the script. The voice says ${quotedOf(difference.onlyInVoice)} where the script says ${quotedOf(difference.onlyInScript)}, in the script words "${difference.scriptPart.join(" ")}". Numbers, symbols, and joined words may differ in form: "40" matches "forty", and "hillclimb" matches "hill climb".`,
    hint: "Use the words of the script. To say other words, change the script first with set_script.",
  };
}
