import { z } from "zod";

export const criteria = {
  clean: "No visible fault in the target.",
  fingers: "Extra, fused or malformed visible fingers or hands.",
  clothing: "A visible garment conflicts with the intended costume.",
  anatomy: "A visible body or limb has an anatomical fault outside the hands.",
  "object-count":
    "A visible object is missing or duplicated against the facts.",
  other: "Another visible defect.",
};

export const probability = z.number().min(0).max(1);
export const categoryAnswer = z.object({
  type: z.literal("choice"),
  choice: z.string().refine((choice) => Object.hasOwn(criteria, choice)),
  confidence: probability,
});

export const questions = {
  fault: {
    type: "noul",
    instructions:
      "Does the target have a visible defect given the cast facts and reference? Ignore hidden details.",
  },
  category: {
    type: "choice",
    criteria,
    instructions:
      "Which category best describes the most evident fault in the target? Select clean when no fault is visible.",
  },
};
