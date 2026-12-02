import {
  reviewCountTextOf,
  reviewCountsOf,
  reviewTotalOf,
} from "@yumekit/project/takes";
import type { Chapter, Take } from "./takeTypes.js";
import { stepNames } from "./takeStepNames.js";

export interface SlateProgress {
  line: string;
  share: number | undefined;
}

function chapterLineOf(options: { take: Take; chapters: Chapter[] }): string {
  const { take, chapters } = options;
  const index = chapters.findIndex((chapter) => chapter.id === take.chapterId);
  const chapter = chapters[index];
  const step = `${stepNames[take.step]}.`;
  if (chapter === undefined || chapters.length < 2) return step;
  return `Chapter ${String(index + 1)}, ${chapter.title}. ${step}`;
}

function madeLineOf(options: { made: number; earlier: number }): string {
  const { made, earlier } = options;
  const before = `${String(earlier)} from before`;
  if (made === 0) return `The lead put ${before} in this take.`;
  if (earlier === 0) return `The lead made ${String(made)} new.`;
  return `The lead made ${String(made)} new and put ${before} in this take.`;
}

function summaryOf(take: Take): string {
  const earlier = take.items.filter(
    (item) =>
      item.kind === "asset" &&
      item.earlier === true &&
      item.replaces === undefined,
  ).length;
  const made = take.items.length - earlier;
  const remade = take.items.filter(
    (item) => item.kind === "asset" && item.replaces !== undefined,
  ).length;
  if (take.state === "sent") {
    const counts = reviewCountsOf(take.notes);
    return reviewTotalOf(counts) === 0
      ? "You approved this take."
      : `You sent this take: ${reviewCountTextOf(counts)}.`;
  }
  if (remade > 0) {
    return `The lead made ${String(remade)} again from your notes.`;
  }
  return madeLineOf({ made, earlier });
}

export function TakeSlate(props: {
  take: Take;
  chapters: Chapter[];
  progress: SlateProgress | undefined;
}) {
  const { take, progress } = props;
  return (
    <header className="take-slate-head">
      <div className="slate" aria-label={`Take ${String(take.number)}`}>
        <span>Take</span>
        <strong>{take.number}</strong>
      </div>
      <div className="slate-facts">
        <p>{chapterLineOf({ take, chapters: props.chapters })}</p>
        <p className="fact lead" aria-live="polite">
          {progress === undefined ? summaryOf(take) : progress.line}
        </p>
        {progress === undefined ? undefined : (
          <div
            className="progress wide"
            data-moving={progress.share === undefined}
          >
            <i style={{ width: `${String((progress.share ?? 0.4) * 100)}%` }} />
          </div>
        )}
      </div>
    </header>
  );
}
