import { useEffect, useRef } from "react";
import { takeTitleOf, waitingTakesOf } from "@yumekit/project/takes";
import type { Chapter, Take } from "../takes/takeTypes.js";
import {
  askForNotices,
  playChime,
  showNotice,
  titleWithCount,
} from "./signals.js";

export function readyNoticeOf(options: {
  take: Take;
  chapters: readonly Chapter[];
}): string {
  return `${takeTitleOf(options)} is ready for you`;
}

export function useReadySignal(options: {
  takes: readonly Take[];
  chapters: readonly Chapter[];
  projectName: string;
  questionId: string | undefined;
}): void {
  const { takes, chapters, projectName, questionId } = options;
  const known = useRef<ReadonlySet<string> | undefined>(undefined);
  const readyIds = waitingTakesOf(takes).map((take) => take.id);
  const readyKey = readyIds.join(" ");

  useEffect(() => {
    document.addEventListener("pointerdown", askForNotices, {
      once: true,
      capture: true,
    });
    return () => {
      document.removeEventListener("pointerdown", askForNotices, true);
    };
  }, []);

  useEffect(() => {
    if (questionId === undefined) return;
    playChime();
    if (document.hidden) showNotice("Your answer is needed in chat.");
  }, [questionId]);

  useEffect(() => {
    const ready = waitingTakesOf(takes);
    const previous = known.current;
    known.current = new Set(ready.map((take) => take.id));
    if (previous === undefined) return;
    const fresh = ready.filter((take) => !previous.has(take.id));
    if (fresh.length === 0) return;
    playChime();
    for (const take of fresh) showNotice(readyNoticeOf({ take, chapters }));
  }, [takes, chapters]);

  useEffect(() => {
    document.title = titleWithCount({
      base:
        questionId === undefined
          ? projectName
          : "Answer needed | " + projectName,
      count: readyKey === "" ? 0 : readyKey.split(" ").length,
    });
  }, [projectName, readyKey, questionId]);
}
