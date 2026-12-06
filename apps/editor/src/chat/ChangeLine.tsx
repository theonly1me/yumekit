import { useEffect, useRef, useState } from "react";
import type { ChangeEntry } from "./chatSchemas.js";

function laterText(count: number): string {
  return count === 1
    ? "This also undoes 1 later change."
    : `This also undoes ${String(count)} later changes.`;
}

export function ChangeLine(props: {
  change: ChangeEntry;
  laterCount: number;
  isBusy: boolean;
  onUndo: () => Promise<string | undefined>;
}) {
  const { change, laterCount } = props;
  const [isAsking, setAsking] = useState(false);
  const [failure, setFailure] = useState<string>();
  const confirm = useRef<HTMLDivElement>(null);
  const undoneMark = useRef<HTMLSpanElement>(null);
  const isUndoPressed = useRef(false);

  useEffect(() => {
    if (isAsking) confirm.current?.scrollIntoView({ block: "nearest" });
  }, [isAsking]);

  useEffect(() => {
    if (!change.undone || !isUndoPressed.current) return;
    isUndoPressed.current = false;
    undoneMark.current?.focus();
  }, [change.undone]);

  const undo = () => {
    isUndoPressed.current = true;
    setAsking(false);
    props.onUndo().then(setFailure, (error: unknown) => {
      setFailure(String(error));
    });
  };
  const canUndo = !change.undone && change.undoSteps > 0;
  return (
    <li className="entry change" data-undone={change.undone}>
      <p>
        {change.summary
          .replace(/^You approved take \d+ of the /, "You approved the ")
          .replace(/^You sent take \d+ of the /, "You sent feedback on the ")}
      </p>
      {change.undone ? (
        <span className="fact" tabIndex={-1} ref={undoneMark}>
          Undone
        </span>
      ) : canUndo ? (
        <button
          type="button"
          className="link"
          disabled={props.isBusy}
          onClick={() => {
            if (laterCount === 0) undo();
            else setAsking(true);
          }}
        >
          Undo
        </button>
      ) : undefined}
      {isAsking ? (
        <div
          className="undo-confirm"
          role="group"
          aria-label="Undo the change"
          ref={confirm}
        >
          <p>{laterText(laterCount)}</p>
          <button type="button" className="primary" onClick={undo}>
            Undo them
          </button>
          <button
            type="button"
            onClick={() => {
              setAsking(false);
            }}
          >
            Cancel
          </button>
        </div>
      ) : undefined}
      {failure === undefined ? undefined : (
        <p className="failure" role="alert">
          {failure}
        </p>
      )}
    </li>
  );
}
