const directQuestion =
  /^(?:who|what|when|where|why|how|which|would|should|could|can|do|does|did|is|are|will|shall|have|has|may|ready)\b/i;
const choiceLine = /^(?:[-*+]\s+|[\dA-Z]+[.)]\s+)/;
const codeFence = /^\s*(?:`{3,}|~{3,})/;

export function closingQuestionOf(text: string): string | undefined {
  const lines = text.trimEnd().split("\n");
  while (lines.length > 0) {
    const line = lines.at(-1)?.trim() ?? "";
    if (line !== "" && (!choiceLine.test(line) || line.endsWith("?"))) break;
    lines.pop();
  }
  const last = lines.at(-1)?.trim();
  if (last === undefined || /^[>"'“‘#]/.test(last)) return undefined;
  if (lines.filter((line) => codeFence.test(line)).length % 2 !== 0)
    return undefined;
  const line = last.replace(choiceLine, "").replace(/\*\*|__/g, "");
  const question = line
    .split(/(?<=[.!?])\s+/)
    .at(-1)
    ?.trim();
  if (!question?.endsWith("?")) return undefined;
  if (directQuestion.test(question)) return question;
  return /^[\p{L}\d][^:"“]*\bor\b[^:"“]+\?$/iu.test(question)
    ? question
    : undefined;
}
