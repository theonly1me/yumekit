import { useState } from "react";
import type { Chat } from "../chat/useChat.js";
import { changeEntriesOf, newestLeadChangeOf } from "./changedClips.js";
import { ChangeViewPicker } from "./ChangeViewPicker.js";
import { useVersionWatch } from "./versionWatch.js";

function timeOf(at: string | undefined): string {
  if (at === undefined) return "";
  return new Date(at).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function LeadChanges(props: { chat: Chat }) {
  const { chat } = props;
  const [failure, setFailure] = useState<string>();
  const watch = useVersionWatch();
  const newest = newestLeadChangeOf(chat.entries);
  const changes = changeEntriesOf(chat.entries).toReversed();
  const undo = (changeId: string) => {
    chat
      .undo(changeId)
      .then(setFailure)
      .catch(() => {
        setFailure("The change was not undone. Try again.");
      });
  };
  return (
    <div className="lead-changes">
      {newest === undefined ? undefined : (
        <p className="lead-change-line">
          <span>
            The lead changed {newest.clipIds?.length ?? 0}{" "}
            {newest.clipIds?.length === 1 ? "clip" : "clips"}: {newest.summary}{" "}
            They are marked on the timeline.
          </span>
          <button
            type="button"
            onClick={() => {
              undo(newest.id);
            }}
          >
            Undo this change
          </button>
        </p>
      )}
      {newest === undefined ? undefined : <ChangeViewPicker />}
      {changes.length === 0 ? undefined : (
        <details className="cut-history">
          <summary>History, {changes.length} changes</summary>
          <ol>
            {changes.map((change) => (
              <li key={change.id} data-undone={change.undone}>
                <span className="fact">
                  {timeOf(change.at)} {change.by === "ai" ? "The lead" : "You"}
                </span>
                <span>{change.summary}</span>
                {change.undone ? (
                  <span className="fact">Undone</span>
                ) : (
                  <button
                    type="button"
                    aria-pressed={watch.watched?.changeId === change.id}
                    onClick={() => {
                      watch.watch({
                        changeId: change.id,
                        summary: change.summary,
                      });
                    }}
                  >
                    Watch the cut before
                  </button>
                )}
                {change.undone ? undefined : (
                  <button
                    type="button"
                    onClick={() => {
                      undo(change.id);
                    }}
                  >
                    Go back to before this change
                  </button>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
      {failure === undefined ? undefined : (
        <p className="change-failure" role="alert">
          {failure}
        </p>
      )}
    </div>
  );
}
