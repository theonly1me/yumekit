export interface WordChange {
  voiceWords: string[];
  scriptWords: string[];
  after: string[];
}

export interface VoiceScriptDifference {
  changes: WordChange[];
}

const mostChanges = 5;
const contextWords = 3;
const longestJoin = 3;

function joinedTo(options: {
  words: string[];
  vocabulary: Set<string>;
}): string[] {
  const { words, vocabulary } = options;
  const joined: string[] = [];
  let index = 0;
  while (index < words.length) {
    const size = [longestJoin, 2].find((length) =>
      vocabulary.has(words.slice(index, index + length).join("")),
    );
    const step = size !== undefined && index + size <= words.length ? size : 1;
    joined.push(words.slice(index, index + step).join(""));
    index += step;
  }
  return joined;
}

interface AlignStep {
  voiceWord?: string;
  scriptWord?: string;
  scriptIndex: number;
}

function changesOf(options: {
  steps: AlignStep[];
  script: string[];
}): WordChange[] {
  const changes: WordChange[] = [];
  let open: WordChange | undefined;
  for (const step of options.steps) {
    if (step.voiceWord !== undefined && step.voiceWord === step.scriptWord) {
      open = undefined;
      continue;
    }
    if (open === undefined) {
      const after = options.script.slice(
        Math.max(0, step.scriptIndex - contextWords),
        step.scriptIndex,
      );
      open = { voiceWords: [], scriptWords: [], after };
      changes.push(open);
    }
    if (step.voiceWord !== undefined) open.voiceWords.push(step.voiceWord);
    if (step.scriptWord !== undefined) open.scriptWords.push(step.scriptWord);
  }
  return changes.slice(0, mostChanges);
}

function scoresOf(options: {
  voice: string[];
  script: string[];
}): Int32Array[] {
  const { voice, script } = options;
  const rows = [Int32Array.from({ length: script.length + 1 }, () => 0)];
  for (const [voiceIndex, voiceWord] of voice.entries()) {
    const above = rows[voiceIndex] ?? new Int32Array(script.length + 1);
    const row = new Int32Array(script.length + 1);
    row[0] = -(voiceIndex + 1);
    for (const [scriptIndex, scriptWord] of script.entries()) {
      const diagonal =
        (above[scriptIndex] ?? 0) + (voiceWord === scriptWord ? 1 : -1);
      row[scriptIndex + 1] = Math.max(
        diagonal,
        (above[scriptIndex + 1] ?? 0) - 1,
        (row[scriptIndex] ?? 0) - 1,
      );
    }
    rows.push(row);
  }
  return rows;
}

function bestEndOf(lastRow: Int32Array): number {
  let bestEnd = 0;
  for (const [index, score] of lastRow.entries()) {
    if (score >= (lastRow[bestEnd] ?? 0)) bestEnd = index;
  }
  return bestEnd;
}

export function differenceOf(options: {
  voice: string[];
  script: string[];
}): VoiceScriptDifference {
  const voice = joinedTo({
    words: options.voice,
    vocabulary: new Set(options.script),
  });
  const script = joinedTo({
    words: options.script,
    vocabulary: new Set(voice),
  });
  const rows = scoresOf({ voice, script });
  const steps: AlignStep[] = [];
  let voiceIndex = voice.length;
  let scriptIndex = bestEndOf(rows[voiceIndex] ?? new Int32Array());
  while (voiceIndex > 0) {
    const score = rows[voiceIndex]?.[scriptIndex] ?? 0;
    const voiceWord = voice[voiceIndex - 1] ?? "";
    const scriptWord = script[scriptIndex - 1];
    const diagonal = rows[voiceIndex - 1]?.[scriptIndex - 1];
    const isMatch = voiceWord === scriptWord;
    if (
      scriptWord !== undefined &&
      diagonal !== undefined &&
      score === diagonal + (isMatch ? 1 : -1)
    ) {
      steps.unshift({ voiceWord, scriptWord, scriptIndex: scriptIndex - 1 });
      voiceIndex -= 1;
      scriptIndex -= 1;
    } else if (score === (rows[voiceIndex - 1]?.[scriptIndex] ?? 0) - 1) {
      steps.unshift({ voiceWord, scriptIndex });
      voiceIndex -= 1;
    } else {
      steps.unshift({
        scriptWord: scriptWord ?? "",
        scriptIndex: scriptIndex - 1,
      });
      scriptIndex -= 1;
    }
  }
  return { changes: changesOf({ steps, script }) };
}
