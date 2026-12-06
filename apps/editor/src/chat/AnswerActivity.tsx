import type { AnswerEntry, AnswerStep } from "./chatSchemas.js";
import { MarkdownText } from "./markdown/MarkdownText.js";
import { lineTextOf } from "./stepLines.js";

import "./answerActivity.css";

const toldTool = "tell_person";

function stateOf(options: { step: AnswerStep; answer: AnswerEntry }): string {
  if (options.step.reason !== undefined) return "Failed";
  switch (options.step.state) {
    case "failed":
      return "Failed";
    case "done":
      return "Done";
    case "running":
      return options.answer.state === "running"
        ? "Running"
        : "No result received";
  }
}

export function AnswerActivity(props: {
  answer: AnswerEntry;
  progressText: string;
}) {
  const { answer } = props;
  const running =
    answer.state === "running"
      ? answer.steps.findLast((step) => step.state === "running")
      : undefined;
  const label = answer.outside === true ? "What the agent did" : "Activity";
  const summaries = answer.summaries ?? [];
  return (
    <details className="answer-activity" open={answer.outside === true}>
      <summary>{running === undefined ? label : lineTextOf(running)}</summary>
      {props.progressText !== "" ? (
        <section aria-label="Progress updates">
          <strong>Progress updates</strong>
          <MarkdownText text={props.progressText} />
        </section>
      ) : undefined}
      {summaries.length > 0 ? (
        <section aria-label="Thinking summaries">
          <strong>Thinking summaries</strong>
          {summaries.map((...[text, index]) => (
            <MarkdownText
              key={index}
              className="activity-summary"
              text={text}
            />
          ))}
        </section>
      ) : undefined}
      {answer.steps.length > 0 ? (
        <ol aria-label="Tool calls">
          {answer.steps.map((step) =>
            step.tool === toldTool ? (
              <li key={step.callId} className="step-told">
                <p>{step.summary}</p>
              </li>
            ) : (
              <li key={step.callId}>
                <span className="step-what">
                  {lineTextOf(step)} <code>{step.tool}</code>
                </span>
                <span>{stateOf({ step, answer })}</span>
                {step.reason === undefined ? undefined : <p>{step.reason}</p>}
                {step.summary === undefined ||
                step.reason !== undefined ? undefined : (
                  <p className="step-summary">{step.summary}</p>
                )}
                {step.progress?.message === undefined ? undefined : (
                  <p>{step.progress.message}</p>
                )}
              </li>
            ),
          )}
        </ol>
      ) : undefined}
    </details>
  );
}
