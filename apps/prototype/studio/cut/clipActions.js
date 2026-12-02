import { onClick } from "../actions.js";
import {
  editTimeline,
  redoEdit,
  refusedWhileWatching,
  undoEdit,
} from "../edits.js";
import { findClip } from "../model/facts.js";
import { removeClips, splitClip } from "../model/operations.js";
import { openComposer, targetText } from "../side/notes.js";
import { clampZoom } from "./zoom.js";
import { change, nextId, notify, showToast, studio } from "../store.js";
import { rangeText, timeText } from "../text.js";
import { togglePlay } from "./play.js";

export function selectedClips() {
  return studio.selection.clipIds
    .map((clipId) => findClip({ timeline: studio.timeline, clipId }))
    .filter((placed) => placed !== undefined);
}

export function splitAtPlayhead() {
  if (refusedWhileWatching()) return;
  const frame = Math.round(studio.playhead);
  const isUnderPlayhead = ({ clip }) =>
    clip.start < frame && frame < clip.start + clip.duration;
  const chosen = selectedClips().filter(isUnderPlayhead);
  const video = studio.timeline.tracks
    .slice(0, 1)
    .flatMap((track) => track.clips.map((clip) => ({ track, clip })))
    .filter(isUnderPlayhead);
  const hits = chosen.length > 0 ? chosen : video;
  if (hits.length === 0) {
    showToast("Move the playhead over a clip to split it.");
    return;
  }
  editTimeline({
    label: `Split ${hits.length === 1 ? "a clip" : `${hits.length} clips`} at ${timeText(frame)}`,
    apply: (timeline) =>
      hits.every(
        ({ clip }) =>
          splitClip({ timeline, clipId: clip.id, frame, idOf: nextId }) !==
          undefined,
      ),
  });
}

export function deleteSelected(options) {
  const { ripple } = options;
  if (refusedWhileWatching()) return;
  const clipIds = [...studio.selection.clipIds];
  if (clipIds.length === 0) {
    showToast("Select a clip first.");
    return;
  }
  editTimeline({
    label: `${ripple ? "Deleted and closed the gap of" : "Deleted"} ${clipIds.length === 1 ? "a clip" : `${clipIds.length} clips`}`,
    apply: (timeline) => removeClips({ timeline, clipIds, ripple }),
  });
  studio.selection = { clipIds: [], shotId: undefined };
  notify();
}

function scopeOfSelection() {
  const range = studio.range;
  if (range !== undefined) {
    return {
      label: rangeText(range),
      target: { kind: "range", start: range.start, end: range.end },
    };
  }
  const chosen = selectedClips();
  const [first] = chosen;
  if (first === undefined) return undefined;
  const label = chosen
    .map(
      ({ track, clip }) =>
        `${track.name.toLowerCase()} clip at ${timeText(clip.start)}`,
    )
    .join(", ");
  return { label, target: { kind: "moment", frame: first.clip.start + 1 } };
}

onClick({
  "toggle-play": () => togglePlay(),
  "pick-platform": ({ data }) => change({ platformId: data.platform }),
  "pick-tool": ({ data }) => change({ tool: data.tool }),
  "toggle-snap": () => change({ snapping: !studio.snapping }),
  undo: () => undoEdit(),
  redo: () => redoEdit(),
  zoom: ({ data }) =>
    change({
      pixelsPerSecond: clampZoom(
        studio.pixelsPerSecond * (data.step === "1" ? 1.5 : 1 / 1.5),
      ),
    }),
  "note-clip": () => {
    const [chosen] = selectedClips();
    if (chosen === undefined) return;
    const { clip } = chosen;
    const target = {
      kind: "range",
      start: clip.start,
      end: clip.start + clip.duration,
      clipId: clip.id,
    };
    openComposer({ target, label: targetText(target) });
  },
  "note-here": () =>
    openComposer({
      target: { kind: "moment", frame: Math.round(studio.playhead) },
      label: `At ${timeText(studio.playhead)}`,
    }),
  "ask-about-selection": () => {
    const scope = scopeOfSelection();
    if (scope === undefined) return;
    change({ scope, sideTab: "chat" });
    requestAnimationFrame(() => document.getElementById("ask-text")?.focus());
  },
  "split-here": () => splitAtPlayhead(),
  "delete-clips": () => deleteSelected({ ripple: false }),
  "ripple-delete": () => deleteSelected({ ripple: true }),
  "join-caption": () => {
    const [placed] = selectedClips();
    if (placed === undefined) return;
    const next = placed.track.clips.find(
      (clip) => clip.start >= placed.clip.start + placed.clip.duration,
    );
    if (next === undefined) {
      showToast("No caption after this one.");
      return;
    }
    editTimeline({
      label: "Joined two captions",
      apply: (timeline) => {
        const current = findClip({ timeline, clipId: placed.clip.id });
        const following = findClip({ timeline, clipId: next.id });
        if (current === undefined || following === undefined) return false;
        current.clip.text = `${current.clip.text} ${following.clip.text}`;
        current.clip.duration =
          following.clip.start + following.clip.duration - current.clip.start;
        removeClips({ timeline, clipIds: [next.id], ripple: false });
        return true;
      },
    });
  },
  "caption-style": ({ data }) => change({ captionStyle: data.style }),
  "inspector-tab": ({ data }) => change({ inspectorTab: data.tab }),
  "reframe-clip": ({ data }) => {
    editTimeline({
      label: "Reframed a clip",
      apply: (timeline) => {
        const placed = findClip({ timeline, clipId: data.clip });
        if (placed === undefined) return false;
        placed.clip.reframe[studio.platformId] = { x: 0.5 };
        return true;
      },
    });
    change({ selection: { clipIds: [data.clip], shotId: undefined } });
  },
});
