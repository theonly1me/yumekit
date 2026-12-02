import { shotColors, shotLights } from "@yumekit/project";
import { z } from "zod";
import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";

function choiceText(options: {
  name: string;
  value: string | null | undefined;
}): string | undefined {
  if (options.value === undefined) return undefined;
  return options.value === null
    ? `no ${options.name}`
    : `${options.name} ${options.value}`;
}

export function registerShotLook(context: HarnessContext): void {
  context.tools.add({
    name: "set_shot_look",
    description:
      "Set the light and the color of one shot: the time of day or the light source, and the film look. The person sees them as camera choices on the Board and can change them. Put both into the start picture prompt and the video prompt of the shot. null removes a choice, and a choice that the call leaves out stays.",
    inputSchema: {
      shot_id: idInput("The id of the shot."),
      light: z
        .enum(shotLights)
        .nullable()
        .optional()
        .describe("The light of the shot, or null for no choice."),
      color: z
        .enum(shotColors)
        .nullable()
        .optional()
        .describe("The film look of the shot, or null for no choice."),
    },
    run: ({ input }) => {
      const choices = [
        choiceText({ name: "light", value: input.light }),
        choiceText({ name: "color", value: input.color }),
      ].filter((choice) => choice !== undefined);
      return applyEditsResult({
        store: context.store,
        edits: [
          {
            kind: "setShotLook",
            shotId: input.shot_id,
            ...(input.light === undefined ? {} : { light: input.light }),
            ...(input.color === undefined ? {} : { color: input.color }),
          },
        ],
        line: `The shot ${input.shot_id} has ${choices.length === 0 ? "the same look" : choices.join(" and ")} now.`,
      });
    },
  });
}
