import { waitingTakesOf } from "@yumekit/project/takes";
import type { Chapter, Take, TakeStep } from "../takes/takeTypes.js";
import "./readyLines.css";

const reviewLabels: Record<TakeStep, string> = {
  story: "Read the story",
  pictures: "Review the pictures",
  clips: "Review the clips and music",
  cut: "Review the cut",
};

export function ReadyLines(props: {
  takes: readonly Take[];
  chapters: Chapter[];
  onOpen: (takeId: string) => void;
}) {
  return waitingTakesOf(props.takes).map((take) => {
    const chapter =
      props.chapters.length > 1
        ? props.chapters.find((each) => each.id === take.chapterId)
        : undefined;
    return (
      <li key={take.id} className="entry ai take-card take-ready">
        <span className="who">AI</span>
        <div className="answer-body">
          <button
            type="button"
            onClick={() => {
              props.onOpen(take.id);
            }}
          >
            {reviewLabels[take.step]}
            {chapter === undefined ? "" : " in " + chapter.title}
          </button>
        </div>
      </li>
    );
  });
}
