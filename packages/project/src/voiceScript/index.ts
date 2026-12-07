import { differenceOf, type VoiceScriptDifference } from "./difference.js";
import { spokenWordsOf } from "./spokenWords.js";

export type { VoiceScriptDifference, WordChange } from "./difference.js";
export { spokenTextOf } from "./spokenText.js";

interface JoinedWords {
  joined: string;
  starts: number[];
  ends: Set<number>;
}

function joinedWordsOf(words: string[]): JoinedWords {
  const starts: number[] = [];
  const ends = new Set<number>();
  let joined = "";
  for (const word of words) {
    starts.push(joined.length);
    joined += word;
    ends.add(joined.length);
  }
  return { joined, starts, ends };
}

function containsRun(options: { script: JoinedWords; run: string[] }): boolean {
  const needle = options.run.join("");
  if (needle === "") return true;
  const { joined, starts, ends } = options.script;
  return starts.some(
    (start) =>
      joined.startsWith(needle, start) && ends.has(start + needle.length),
  );
}

export function voiceMatchesScript(options: {
  script: string;
  voiceTexts: string[];
}): boolean {
  const scriptWords = spokenWordsOf(options.script);
  if (scriptWords.length === 0) return true;
  const script = joinedWordsOf(scriptWords);
  return options.voiceTexts.every((text) =>
    containsRun({ script, run: spokenWordsOf(text) }),
  );
}

export function voiceScriptDifferenceOf(options: {
  script: string;
  text: string;
}): VoiceScriptDifference | undefined {
  if (
    voiceMatchesScript({ script: options.script, voiceTexts: [options.text] })
  ) {
    return undefined;
  }
  return differenceOf({
    voice: spokenWordsOf(options.text),
    script: spokenWordsOf(options.script),
  });
}
