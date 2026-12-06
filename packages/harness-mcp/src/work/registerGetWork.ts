import { z } from "zod";
import { clockLines } from "../clock/clockText.js";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";
import { spendingLineOf, spendingOf } from "../spending/spendingOf.js";
import { workCharacterLimit, workParts, workTextOf } from "./workText/index.js";

export function registerGetWork(context: HarnessContext): void {
  context.tools.add({
    name: "get_work",
    description: `Read the whole video as one text, in this order: the story (style, look, tempo, frame, fonts, cast, script), the shared code, each scene with its props and its code, each timeline with its clips in beats and frames, and the assets with their labels. The first line gives the money spent on paid media calls, the limit, and what remains. Call it first, and before each change to a video that exists, so you change the video as one piece. The text has at most ${String(workCharacterLimit)} characters. A larger work leaves out the code and says so: then ask for part "code" with scene_ids. Write the changes back with put_work.`,
    inputSchema: {
      part: z
        .enum(workParts)
        .optional()
        .describe(
          'The part to read: "all" (default), "story", "code" (the shared code and the scenes), "timelines", or "assets".',
        ),
      scene_ids: z
        .array(idInput("A scene id."))
        .optional()
        .describe(
          'With part "code": the code of these scenes first, in full, then the shared code. The first scene always comes in full. A scene or a shared module that does not fit is named with the call that reads it.',
        ),
      shared_names: z
        .array(idInput("A shared module name."))
        .optional()
        .describe(
          'With part "code": only these shared modules. Give scene_ids [] to read shared code alone.',
        ),
    },
    annotations: { readOnlyHint: true },
    run: async ({ input }) => {
      const spending = await spendingOf(context.mediaTools);
      const snapshot = context.store.read();
      const part = input.part ?? "all";
      const work = workTextOf({
        snapshot,
        part,
        sceneIds: input.scene_ids,
        sharedNames: input.shared_names,
      });
      const clock = await context.clock.read();
      const withClock = part === "all" || part === "story";
      return {
        content: [
          {
            type: "text",
            text: `The work at revision ${String(snapshot.revision)}, part "${part}", ${String(work.text.length)} characters. ${spendingLineOf(spending)}`,
          },
          { type: "text", text: work.text },
          ...(withClock
            ? [{ type: "text" as const, text: clockLines(clock).join("\n") }]
            : []),
        ],
        structuredContent: {
          revision: snapshot.revision,
          part,
          characters: work.text.length,
          left_out: work.leftOut,
          spending,
          clock,
        },
      };
    },
  });
}
