import type { AnswerEntry } from "./chatSchemas.js";
import { MarkdownText } from "./markdown/MarkdownText.js";
import { AnswerActivity } from "./AnswerActivity.js";

const stateLabels: Partial<Record<AnswerEntry["state"], string>> = {
  stopped: "Stopped",
};

export function madeWithTextOf(
  madeWith: NonNullable<AnswerEntry["madeWith"]>,
): string {
  const model =
    madeWith.model === undefined
      ? "its own model"
      : `the model ${madeWith.model}`;
  const effort =
    madeWith.effort === undefined
      ? "its own effort"
      : `${madeWith.effort} effort`;
  return `${madeWith.program} with ${model} and ${effort}`;
}

function isKnown(
  madeWith: AnswerEntry["madeWith"],
): madeWith is NonNullable<AnswerEntry["madeWith"]> {
  return madeWith?.model !== undefined || madeWith?.effort !== undefined;
}

export function AnswerView(props: { answer: AnswerEntry; text: string }) {
  const { answer } = props;
  const progressTextLength = answer.progressTextLength ?? 0;
  const progressText = props.text.slice(0, progressTextLength);
  const text = props.text.slice(progressTextLength).trimStart();
  const isRunning = answer.state === "running";
  const hasActivity =
    progressText !== "" ||
    answer.steps.length > 0 ||
    (answer.summaries?.length ?? 0) > 0;
  const isEmpty = text === "" && !hasActivity;
  const label = stateLabels[answer.state];
  const madeWith = isKnown(answer.madeWith) ? answer.madeWith : undefined;
  if (!isRunning && isEmpty && label === undefined) return undefined;
  return (
    <li
      className="entry ai"
      data-state={answer.state}
      data-outside={answer.outside === true ? "" : undefined}
    >
      <span className="who">
        {answer.outside === true ? "Agent outside the editor" : "AI"}
      </span>
      <div className="answer-body">
        {isRunning && isEmpty && answer.outside !== true ? (
          <p className="thinking">Working on it</p>
        ) : undefined}
        {text === "" ? undefined : (
          <MarkdownText className="answer-text" text={text} />
        )}
        {hasActivity ? (
          <AnswerActivity answer={answer} progressText={progressText} />
        ) : undefined}
        {label === undefined ? undefined : <p className="fact">{label}</p>}
        {madeWith === undefined ? undefined : (
          <p className="made-with">{madeWithTextOf(madeWith)}</p>
        )}
      </div>
    </li>
  );
}
