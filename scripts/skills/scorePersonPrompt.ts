export type PromptScore =
  | { kind: "not-a-person" }
  | { kind: "contradicts" }
  | { kind: "incomplete"; missing: "limbs" | "hand-role" }
  | { kind: "ready" };

const bodyCue =
  /\b(hands?|arms?|legs?|fingers?|person|people|woman|man|girl|boy)\b/i;

const holdsCue =
  /\b(hold|holds|holding|grips|gripping|carries|carrying)\b|\bin (her|his|their|one) hands?\b/i;

const limbCountCue = /\bexactly (one|two|1|2) (arms?|hands?|legs?)\b/i;

const oneHandCue = /\bonly one hand\b/i;

const pluralSwingCue = /\barms\s+(swing|swings|pump|pumps|wave|waves)\b/i;

const holdVerbs = "hold|holds|holding|grips|gripping|carries|carrying";

const bothHoldCue = new RegExp(
  `\\bboth hands\\b[^.]{0,40}\\b(${holdVerbs})\\b`,
  "i",
);

function has(options: { prompt: string; pattern: RegExp }): boolean {
  return options.pattern.test(options.prompt);
}

function sidePattern(options: {
  side: "left" | "right";
  part: "hand" | "arm";
  verbs: string;
  gap: number;
}): RegExp {
  const words = `${options.side} ${options.part}`;
  return new RegExp(
    `\\b${words}\\b[^.]{0,${String(options.gap)}}\\b(${options.verbs})\\b|\\b(${options.verbs})\\b[^.]{0,40}\\b${words}\\b`,
    "i",
  );
}

function sideHolds(options: {
  prompt: string;
  side: "left" | "right";
}): boolean {
  return has({
    prompt: options.prompt,
    pattern: sidePattern({
      side: options.side,
      part: "hand",
      verbs: holdVerbs,
      gap: 80,
    }),
  });
}

function sideSwings(options: {
  prompt: string;
  side: "left" | "right";
}): boolean {
  return has({
    prompt: options.prompt,
    pattern: sidePattern({
      side: options.side,
      part: "arm",
      verbs: "swing|swings|pump|pumps|wave|waves",
      gap: 40,
    }),
  });
}

function withoutNegatedCounts(prompt: string): string {
  return prompt.replace(/\bno (?:third|fourth) hand\b/gi, "");
}

function personCount(prompt: string): number {
  return /\b(?:exactly )?two (?:people|persons)\b/i.test(prompt) ? 2 : 1;
}

function statedHandCount(prompt: string): number | undefined {
  const words: Record<string, number> = {
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    "3": 3,
    "4": 4,
    "5": 5,
    "6": 6,
  };
  const match = /\b(three|four|five|six|3|4|5|6) hands\b/i.exec(prompt);
  const word = match?.[1]?.toLowerCase();
  return word === undefined ? undefined : words[word];
}

function hasExtraHands(prompt: string): boolean {
  const text = withoutNegatedCounts(prompt);
  if (/\b(?:third|fourth) hand\b/i.test(text)) return true;
  const stated = statedHandCount(text);
  return stated !== undefined && stated > personCount(prompt) * 2;
}

export function scorePersonPrompt(prompt: string): PromptScore {
  if (!(
    has({ prompt, pattern: bodyCue }) || has({ prompt, pattern: holdsCue })
  )) {
    return { kind: "not-a-person" };
  }
  if (hasExtraHands(prompt)) return { kind: "contradicts" };
  const holdLeft = sideHolds({ prompt, side: "left" });
  const holdRight = sideHolds({ prompt, side: "right" });
  if (
    (holdLeft && sideSwings({ prompt, side: "left" })) ||
    (holdRight && sideSwings({ prompt, side: "right" }))
  ) {
    return { kind: "contradicts" };
  }
  const holds = has({ prompt, pattern: holdsCue }) || holdLeft || holdRight;
  if (has({ prompt, pattern: pluralSwingCue }) && holds) {
    return { kind: "contradicts" };
  }
  if (!(
    has({ prompt, pattern: limbCountCue }) ||
    has({ prompt, pattern: oneHandCue })
  )) {
    return { kind: "incomplete", missing: "limbs" };
  }
  if (
    holds &&
    !has({ prompt, pattern: oneHandCue }) &&
    !holdLeft &&
    !holdRight &&
    !has({ prompt, pattern: bothHoldCue })
  ) {
    return { kind: "incomplete", missing: "hand-role" };
  }
  return { kind: "ready" };
}
