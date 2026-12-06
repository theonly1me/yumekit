import { z } from "zod";
import type { HarnessContext } from "../context.js";
import { successResult } from "../results.js";

export const tellPersonTool = "tell_person";

export type TellPerson = (text: string) => Promise<boolean>;

const shownLine = "The person sees it in the chat of the editor. Go on.";

const notShownLine =
  "No editor shows your work now, so nobody saw it. Go on, and give the same news in your answer text.";

export function registerTellPerson(
  context: HarnessContext & { tellPerson: TellPerson | undefined },
): void {
  context.tools.add({
    name: tellPersonTool,
    description:
      'Tell the person who watches the yumekit editor what you do now and why, in one to three short plain sentences, for example: "I am capturing the news page, so the video can show the real headline." The editor shows it in its chat between your tool calls. The editor never sees the text that you write to your own program, so only tell_person reaches the person there. Call it when you start, before each new step of the work, and when you finish: your last text, in its first sentence, names the change that the person can undo. It changes nothing in the project and never waits for an answer. Inside a chat request of the editor, write in your answer text instead.',
    inputSchema: {
      text: z
        .string()
        .trim()
        .min(1)
        .max(600)
        .describe("What you do now and why, in plain words."),
    },
    annotations: { readOnlyHint: true },
    run: async ({ input }) => {
      const shown =
        context.tellPerson === undefined
          ? false
          : await context.tellPerson(input.text);
      const line = shown ? shownLine : notShownLine;
      return successResult({ line, data: { shown, next: line } });
    },
  });
}
