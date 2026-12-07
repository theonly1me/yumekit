export interface VoiceScriptDifference {
  onlyInVoice: string[];
  onlyInScript: string[];
  scriptPart: string[];
}

const mostListedWords = 12;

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
  const { voice, script } = options;
  const rows = scoresOf({ voice, script });
  const onlyInVoice: string[] = [];
  const onlyInScript: string[] = [];
  let voiceIndex = voice.length;
  const end = bestEndOf(rows[voiceIndex] ?? new Int32Array());
  let scriptIndex = end;
  while (voiceIndex > 0) {
    const score = rows[voiceIndex]?.[scriptIndex] ?? 0;
    const voiceWord = voice[voiceIndex - 1] ?? "";
    const scriptWord = script[scriptIndex - 1];
    const diagonal = rows[voiceIndex - 1]?.[scriptIndex - 1];
    const isMatch = voiceWord === scriptWord;
    if (
      scriptIndex > 0 &&
      diagonal !== undefined &&
      score === diagonal + (isMatch ? 1 : -1)
    ) {
      if (!isMatch) {
        onlyInVoice.unshift(voiceWord);
        onlyInScript.unshift(scriptWord ?? "");
      }
      voiceIndex -= 1;
      scriptIndex -= 1;
    } else if (score === (rows[voiceIndex - 1]?.[scriptIndex] ?? 0) - 1) {
      onlyInVoice.unshift(voiceWord);
      voiceIndex -= 1;
    } else {
      onlyInScript.unshift(scriptWord ?? "");
      scriptIndex -= 1;
    }
  }
  return {
    onlyInVoice: onlyInVoice.slice(0, mostListedWords),
    onlyInScript: onlyInScript.slice(0, mostListedWords),
    scriptPart: script.slice(scriptIndex, end),
  };
}
