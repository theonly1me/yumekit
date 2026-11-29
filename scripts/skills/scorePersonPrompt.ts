export type PromptScore =
  | { kind: "not-a-person" }
  | { kind: "contradicts" }
  | { kind: "incomplete"; missing: "limbs" | "hand-role" }
  | { kind: "ready" };

const bodyCue =
  /\b(hands?|arms?|legs?|fingers?|person|people|woman|man|girl|boy)\b/i;

const holdsCue =
  /\b(hold|holds|holding|grips|gripping|carries|carrying)\b|\bin (her|his|their|one) hands?\b/i;

const swingCue = /\barms?\s+(swing|swings|pump|pumps|wave|waves)\b/i;

const limbCountCue = /\bexactly (one|two|1|2) (arms?|hands?|legs?)\b/i;

const oneHandCue = /\bonly one hand\b/i;

const leftHandCue = /\bleft hand\b/i;

const rightSideCue = /\bright (hand|arm)\b/i;

export function scorePersonPrompt(prompt: string): PromptScore {
  const aboutABody = bodyCue.test(prompt) || holdsCue.test(prompt);
  if (!aboutABody) return { kind: "not-a-person" };
  const holds = holdsCue.test(prompt);
  const namesBothHands = leftHandCue.test(prompt) && rightSideCue.test(prompt);
  if (swingCue.test(prompt) && holds && !namesBothHands) {
    return { kind: "contradicts" };
  }
  if (!(limbCountCue.test(prompt) || oneHandCue.test(prompt))) {
    return { kind: "incomplete", missing: "limbs" };
  }
  if (
    holds &&
    !oneHandCue.test(prompt) &&
    !leftHandCue.test(prompt) &&
    !rightSideCue.test(prompt)
  ) {
    return { kind: "incomplete", missing: "hand-role" };
  }
  return { kind: "ready" };
}
