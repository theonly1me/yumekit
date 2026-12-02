import { useState } from "react";
import type { Chat } from "../chat/useChat.js";
import type { Timeline } from "../engine/snapshot.js";
import {
  changeEntriesOf,
  clipIdsOn,
  newestLeadChangeOf,
  type ChangeEntry,
} from "./changedClips.js";
import { ChangeViewPicker } from "./ChangeViewPicker.js";
import { CutHistory } from "./CutHistory.js";
import { useCutOutput, useVersionWatch } from "./versionWatch.js";

function clipCountText(count: number): string {
  if (count === 0) return "Its clips are in another shape.";
  return count === 1
    ? "1 clip is marked on the timeline."
    : `${String(count)} clips are marked on the timeline.`;
}

export function LeadChanges(props: {
  chat: Chat;
  timeline: Timeline;
  onSeek: (frame: number) => void;
}) {
  const { chat } = props;
  const [failure, setFailure] = useState<string>();
  const watch = useVersionWatch();
  const outputId = useCutOutput();
  const newest = newestLeadChangeOf(chat.entries);
  const changes = changeEntriesOf(chat.entries).toReversed();
  const clipsOf = (change: ChangeEntry) =>
    clipIdsOn({ keys: change.clipIds ?? [], outputId });
  const jumpTo = (change: ChangeEntry | undefined) => {
    if (change === undefined) return;
    const changed = new Set(clipsOf(change));
    const starts = props.timeline.tracks
      .flatMap((track) => [...track.clips])
      .filter((clip) => changed.has(clip.id))
      .map((clip) => clip.startFrame);
    if (starts.length > 0) props.onSeek(Math.min(...starts));
  };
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
            The lead's newest change: {newest.summary}{" "}
            {clipCountText(clipsOf(newest).length)}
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
      {newest === undefined ? undefined : (
        <ChangeViewPicker
          onCompare={() => {
            jumpTo(newest);
          }}
        />
      )}
      <CutHistory
        changes={changes}
        onWatch={(change) => {
          watch.watch({ changeId: change.id, summary: change.summary });
          jumpTo(change);
        }}
        onUndo={undo}
      />
      {failure === undefined ? undefined : (
        <p className="change-failure" role="alert">
          {failure}
        </p>
      )}
    </div>
  );
}
