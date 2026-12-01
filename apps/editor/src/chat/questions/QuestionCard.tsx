import { useEffect, useId, useRef } from "react";
import type { QuestionCard as Card } from "./useQuestionCard.js";
import "./questions.css";

export function QuestionCard(props: {
  card: Card;
  isSending: boolean;
  onSend: () => void;
}) {
  const { card } = props;
  const element = useRef<HTMLElement>(null);
  useEffect(() => {
    element.current?.scrollIntoView({ block: "nearest" });
  }, []);
  const ownWordsId = useId();
  const hintId = useId();
  const { question } = card;
  if (question === undefined) return undefined;
  const canSend = card.isComplete && !props.isSending;
  const goOn = () => {
    if (!card.isLast) card.move(1);
    else if (canSend) props.onSend();
  };
  return (
    <section
      ref={element}
      className="question-card"
      aria-label="Questions from the AI"
    >
      <strong className="question-needed">Your answer is needed</strong>
      {card.count > 1 || question.multiple ? (
        <p className="question-count">
          Question {card.index + 1} of {card.count}
          {question.multiple ? ". Pick one or more." : ""}
        </p>
      ) : undefined}
      <p className="question-text">{question.text}</p>
      {question.options.length > 0 ? (
        <div className="option-chips" role="group" aria-label={question.text}>
          {question.options.map((option) => (
            <button
              key={option}
              type="button"
              className="option-chip"
              aria-pressed={card.answer.choices.includes(option)}
              onClick={() => {
                card.choose(option);
              }}
            >
              {option}
            </button>
          ))}
        </div>
      ) : undefined}
      <label htmlFor={ownWordsId} className="hidden-label">
        Your own answer
      </label>
      <input
        id={ownWordsId}
        type="text"
        className="own-words"
        placeholder={
          question.options.length === 0
            ? "Your answer"
            : question.multiple
              ? "Or add your own words"
              : "Or in your own words"
        }
        value={card.answer.ownWords}
        onChange={(event) => {
          card.writeOwnWords(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          goOn();
        }}
      />
      {card.count > 1 && card.isLast && !card.isComplete ? (
        <p className="question-hint" id={hintId}>
          Answer each question to send them. Or write in the box below: your
          message goes with the answers you gave.
        </p>
      ) : undefined}
      <div className="question-nav">
        {card.count > 1 ? (
          <button
            type="button"
            disabled={card.index === 0}
            onClick={() => {
              card.move(-1);
            }}
          >
            Back
          </button>
        ) : undefined}
        {card.isLast ? (
          <button
            type="button"
            className="primary"
            disabled={!canSend}
            aria-describedby={
              card.count > 1 && !card.isComplete ? hintId : undefined
            }
            onClick={props.onSend}
          >
            {card.count === 1 ? "Send answer" : "Send my answers"}
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            onClick={() => {
              card.move(1);
            }}
          >
            Next
          </button>
        )}
      </div>
    </section>
  );
}
