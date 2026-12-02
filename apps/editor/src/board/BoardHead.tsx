import { useState } from "react";
import type { EngineClient } from "../engine/engineClient.js";
import type { RailStep } from "../project/bar/railSteps.js";
import type { TakeStep } from "../project/takes/takeTypes.js";
import type { ProjectWork } from "../project/work/useProjectWork.js";
import { boardCallOf, renamedChaptersInput } from "./boardCalls.js";
import type { BoardPlace } from "../project/work/WorkHead.js";
import { InlineText } from "./InlineText.js";

export function BoardHead(props: {
  client: EngineClient;
  work: ProjectWork;
  hasPlanChapters: boolean;
  steps: RailStep[];
  shownStep: TakeStep | undefined;
  onStep: (step: TakeStep) => void;
  place: BoardPlace;
  onPlace: (place: BoardPlace) => void;
}) {
  const { facts } = props.work;
  const [failure, setFailure] = useState<string>();
  const call = boardCallOf({ client: props.client, onFailure: setFailure });
  const chapter = facts.chapters[facts.chapterIndex];
  const go = (index: number) => {
    const next = facts.chapters[index];
    if (next === undefined) return;
    props.work.show({ choice: { kind: "auto" }, chapterId: next.id });
  };
  if (chapter === undefined) return undefined;
  return (
    <div className="board-head">
      <nav className="chapter-nav" aria-label="Chapters">
        <button
          type="button"
          onClick={() => {
            props.onPlace("overview");
          }}
        >
          Board
        </button>
        {facts.chapters.length < 2 ? undefined : (
          <>
            <span className="fact">
              Chapter {facts.chapterIndex + 1} of {facts.chapters.length}
            </span>
            <button
              type="button"
              disabled={facts.chapterIndex === 0}
              onClick={() => {
                go(facts.chapterIndex - 1);
              }}
            >
              Previous chapter
            </button>
            <button
              type="button"
              disabled={facts.chapterIndex === facts.chapters.length - 1}
              onClick={() => {
                go(facts.chapterIndex + 1);
              }}
            >
              Next chapter
            </button>
          </>
        )}
      </nav>
      <InlineText
        as="h2"
        className="chapter-title"
        text={chapter.title}
        label="Name of the chapter"
        isOff={!props.hasPlanChapters}
        onSave={(title) => {
          call({
            name: "set_chapters",
            input: renamedChaptersInput({
              chapters: facts.chapters,
              chapterId: chapter.id,
              title: title.slice(0, 80),
            }),
          });
        }}
      />
      {(chapter.paragraphs ?? []).map((...[paragraph, index]) => (
        <InlineText
          key={`${String(index)}-${paragraph}`}
          as="p"
          className="chapter-prose"
          text={paragraph}
          label={`Paragraph ${String(index + 1)} of the chapter`}
          onSave={(text) => {
            call({
              name: "set_chapter_text",
              input: {
                chapter_id: chapter.id,
                paragraphs: (chapter.paragraphs ?? []).map((...[each, at]) =>
                  at === index ? text.slice(0, 2000) : each,
                ),
              },
            });
          }}
        />
      ))}
      <div className="segments" role="group" aria-label="Shots or media">
        {(["shots", "media"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={props.place === tab}
            onClick={() => {
              props.onPlace(tab);
            }}
          >
            {tab === "shots" ? "Shots" : "Media"}
          </button>
        ))}
      </div>
      <ol className="step-tabs" aria-label="Steps of this chapter">
        {props.steps.map((step) => (
          <li key={step.step}>
            <button
              type="button"
              className="rail-step"
              data-status={step.status}
              aria-current={props.shownStep === step.step ? "step" : undefined}
              disabled={step.status === "next"}
              onClick={() => {
                props.onStep(step.step);
              }}
            >
              {step.label}
            </button>
          </li>
        ))}
      </ol>
      {failure === undefined ? undefined : (
        <p className="change-failure" role="alert">
          {failure}
        </p>
      )}
    </div>
  );
}
