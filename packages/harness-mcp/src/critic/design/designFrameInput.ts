import { designAnswers } from "@yumekit/project";
import { z } from "zod";
import { idInput } from "../../inputs.js";

const observation = z.strictObject({
  question: z.int().min(1).describe("The number of the question."),
  seen: z.string().trim().min(1).describe("What the frame shows."),
});

const designObservation = z.discriminatedUnion("answer", [
  observation.extend({ answer: z.enum(designAnswers).exclude(["no"]) }),
  observation.extend({
    answer: z.literal("no"),
    visible_conflict: z
      .string()
      .trim()
      .min(1)
      .describe(
        "Name only the specific visible mismatch with the reference or planned shot. Use cannot-see when the evidence is hidden or uncertain.",
      ),
  }),
]);

export const designFrameInput = z.strictObject({
  cast_id: idInput("The person of the design check."),
  asset_id: idInput("The picture of this answer.")
    .optional()
    .describe("The picture of this answer, for a picture or a sheet."),
  seconds: z
    .number()
    .min(0)
    .optional()
    .describe("The time of the frame, for a clip."),
  answers: z
    .array(designObservation)
    .describe("One answer for each question of this person."),
});
