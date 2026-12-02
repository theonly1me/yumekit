import { z } from "zod";
import { applyEditsResult } from "../applyEditsResult.js";
import type { HarnessContext } from "../context.js";
import { idInput } from "../inputs.js";

export function registerBoardTools(context: HarnessContext): void {
  context.tools.add({
    name: "set_chapter_text",
    description:
      "Replace the story of one chapter: the prose that the person reads on the chapter page, one string for each paragraph. An empty list removes the text.",
    inputSchema: {
      chapter_id: idInput("The id of the chapter."),
      paragraphs: z
        .array(z.string().trim().min(1).max(2000))
        .max(40)
        .describe("The paragraphs of the chapter, in reading order."),
    },
    run: ({ input }) =>
      applyEditsResult({
        store: context.store,
        edits: [
          {
            kind: "setChapterText",
            chapterId: input.chapter_id,
            paragraphs: input.paragraphs,
          },
        ],
        line: `The chapter ${input.chapter_id} has ${String(input.paragraphs.length)} ${input.paragraphs.length === 1 ? "paragraph" : "paragraphs"} now.`,
      }),
  });
  context.tools.add({
    name: "set_shot_name",
    description:
      "Name one shot of the story plan in a few plain words that say what it shows, for example 'Wren casts off'. The person sees the name over every version of the shot.",
    inputSchema: {
      shot_id: idInput("The id of the shot."),
      name: z
        .string()
        .trim()
        .min(1)
        .max(60)
        .describe("The name, 1 to 60 characters."),
    },
    run: ({ input }) =>
      applyEditsResult({
        store: context.store,
        edits: [
          { kind: "renameShot", shotId: input.shot_id, name: input.name },
        ],
        line: `The shot ${input.shot_id} is now called "${input.name}".`,
      }),
  });
  context.tools.add({
    name: "set_shot_lock",
    description:
      "Lock or unlock one shot. Only the person locks or unlocks a shot, from the editor. While a shot is locked, no change of the AI can touch its plan, its pictures and clips, or the content of its clips.",
    inputSchema: {
      shot_id: idInput("The id of the shot."),
      locked: z.boolean().describe("true locks the shot. false unlocks it."),
    },
    run: ({ input }) =>
      applyEditsResult({
        store: context.store,
        edits: [
          { kind: "setShotLock", shotId: input.shot_id, locked: input.locked },
        ],
        line: `The shot ${input.shot_id} is ${input.locked ? "locked" : "unlocked"}.`,
      }),
  });
  context.tools.add({
    name: "set_asset_label",
    description:
      "Name one picture, clip, or sound in a few plain words, for example 'Wren at the wheel, handheld'. The person sees the name on the version.",
    inputSchema: {
      asset_id: idInput("The id of the asset."),
      label: z
        .string()
        .trim()
        .min(1)
        .max(200)
        .describe("The name of the asset."),
    },
    run: ({ input }) =>
      applyEditsResult({
        store: context.store,
        edits: [
          {
            kind: "setAssetLabel",
            assetId: input.asset_id,
            label: input.label,
          },
        ],
        line: `The asset ${input.asset_id} is now called "${input.label}".`,
      }),
  });
  context.tools.add({
    name: "discard_asset",
    description:
      "Discard or restore one picture, clip, or sound. A discarded asset leaves the Board and stays in the Media tab of its chapter, where the person can restore it. Discard only what the person asks for.",
    inputSchema: {
      asset_id: idInput("The id of the asset."),
      discarded: z.boolean().describe("true discards it. false restores it."),
    },
    run: ({ input }) =>
      applyEditsResult({
        store: context.store,
        edits: [
          {
            kind: "setAssetDiscarded",
            assetId: input.asset_id,
            discarded: input.discarded,
          },
        ],
        line: `The asset ${input.asset_id} is ${input.discarded ? "discarded" : "restored"}.`,
      }),
  });
}
