import { z } from "zod";
import { categoryAnswer, probability } from "./questions.ts";
import type { Provider } from "./providers.ts";

const usage = z.object({ input_tokens: z.int().nonnegative() });
const systemOne = z.object({
  usage,
  answers: z.object({
    fault: z.object({ type: z.literal("noul"), noul: probability }),
    category: categoryAnswer,
  }),
});
const openAi = z.object({
  usage,
  answers: z
    .array(
      z.union([
        categoryAnswer.extend({ name: z.literal("category") }),
        z.object({
          type: z.literal("predicate"),
          name: z.literal("fault"),
          probability,
        }),
      ]),
    )
    .length(2),
});
export function answerOf(options: { provider: Provider; data: unknown }) {
  if (options.provider === "openai") {
    const result = openAi.safeParse(options.data);
    if (!result.success) return undefined;
    const category = result.data.answers.find(
      (answer) => answer.type === "choice",
    );
    const fault = result.data.answers.find(
      (answer) => answer.type === "predicate",
    );
    if (!fault || !category) return undefined;
    return {
      tokens: result.data.usage.input_tokens,
      finding: {
        category: category.choice,
        confidence: category.confidence,
        fault_probability: fault.probability,
      },
    };
  }
  const parsed =
    options.provider === "jev"
      ? systemOne.safeParse(options.data)
      : z
          .object({ success: z.literal(true), result: systemOne })
          .transform((response) => response.result)
          .safeParse(options.data);
  if (!parsed.success) return undefined;
  const { answers } = parsed.data;
  return {
    tokens: parsed.data.usage.input_tokens,
    finding: {
      category: answers.category.choice,
      confidence: answers.category.confidence,
      fault_probability: answers.fault.noul,
    },
  };
}
