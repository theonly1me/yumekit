import { useState } from "react";
import type { ChangeEntry } from "./changedClips.js";
import { useVersionWatch } from "./versionWatch.js";

function timeOf(at: string | undefined): string {
  if (at === undefined) return "";
  return new Date(at).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function touchesTheCut(change: ChangeEntry): boolean {
  return (change.clipIds ?? []).length > 0;
}

export function CutHistory(props: {
  changes: readonly ChangeEntry[];
  onWatch: (change: ChangeEntry) => void;
  onUndo: (changeId: string) => void;
}) {
  const watch = useVersionWatch();
  const [showsAll, setShowsAll] = useState(false);
  const cutChanges = props.changes.filter(touchesTheCut);
  const shown = showsAll ? props.changes : cutChanges;
  if (props.changes.length === 0) return undefined;
  return (
    <details className="cut-history">
      <summary>
        History of the cut, {cutChanges.length}{" "}
        {cutChanges.length === 1 ? "change" : "changes"}
      </summary>
      <label className="fact cut-history-all">
        <input
          type="checkbox"
          checked={showsAll}
          onChange={(event) => {
            setShowsAll(event.currentTarget.checked);
          }}
        />{" "}
        Show every change of the project ({props.changes.length})
      </label>
      <ol>
        {shown.map((change) => (
          <li key={change.id} data-undone={change.undone}>
            <span className="fact">
              {timeOf(change.at)} {change.by === "ai" ? "The lead" : "You"}
            </span>
            <span>{change.summary}</span>
            {change.undone ? (
              <span className="fact">Undone</span>
            ) : (
              <>
                <button
                  type="button"
                  className="link"
                  aria-pressed={watch.watched?.changeId === change.id}
                  onClick={() => {
                    props.onWatch(change);
                  }}
                >
                  Watch the cut before
                </button>
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    props.onUndo(change.id);
                  }}
                >
                  Go back to before this change
                </button>
              </>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}
