import type { EngineClient } from "../engine/engineClient.js";
import { changeProject } from "../scenes/directChange.js";
import type { Chapter } from "../project/takes/takeTypes.js";

export type BoardCall = (options: { name: string; input: object }) => void;

export function boardCallOf(options: {
  client: EngineClient;
  onFailure: (message: string) => void;
}): BoardCall {
  return ({ name, input }) => {
    changeProject({ client: options.client, name, input })
      .then((outcome) => {
        if (outcome.kind === "failed") options.onFailure(outcome.message);
      })
      .catch(() => {
        options.onFailure("The change did not apply. Try again.");
      });
  };
}

export function renamedChaptersInput(options: {
  chapters: readonly Chapter[];
  chapterId: string;
  title: string;
}): object {
  return {
    chapters: options.chapters.map((chapter) => ({
      chapter_id: chapter.id,
      title: chapter.id === options.chapterId ? options.title : chapter.title,
      shot_ids: chapter.shotIds,
    })),
  };
}
