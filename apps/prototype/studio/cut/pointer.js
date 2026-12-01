import { editTimeline } from "../edits.js";
import { assetById, endOf, findClip, placedClips } from "../model/facts.js";
import { moveClip, splitClip, trimClip } from "../model/operations.js";
import {
  change,
  framesPerSecond,
  nextId,
  showToast,
  studio,
} from "../store.js";
import { secondsText } from "../text.js";
import { endDrag, startDrag } from "./dragState.js";
import { rangeDrag } from "./rangeDrag.js";
import { seek } from "./play.js";

function frameAt(options) {
  const { lanes, clientX } = options;
  const rect = lanes.getBoundingClientRect();
  return Math.max(
    0,
    ((clientX - rect.left) / studio.pixelsPerSecond) * framesPerSecond,
  );
}

export function snapped(options) {
  const { frame, clipId } = options;
  if (!studio.snapping) return frame;
  const reach = (8 / studio.pixelsPerSecond) * framesPerSecond;
  const edges = placedClips(studio.timeline)
    .filter(({ clip }) => clip.id !== clipId)
    .flatMap(({ clip }) => [clip.start, endOf(clip)]);
  const nearest = [...edges, Math.round(studio.playhead)].reduce(
    (...[best, edge]) =>
      Math.abs(edge - frame) < Math.abs(best - frame) ? edge : best,
    Number.POSITIVE_INFINITY,
  );
  return Math.abs(nearest - frame) <= reach ? nearest : frame;
}

function selectClip(options) {
  const { clipId, add } = options;
  const ids = studio.selection.clipIds;
  if (add) {
    studio.selection.clipIds = ids.includes(clipId)
      ? ids.filter((id) => id !== clipId)
      : [...ids, clipId];
  } else if (!ids.includes(clipId)) {
    studio.selection.clipIds = [clipId];
  }
  studio.selection.shotId = undefined;
  studio.range = undefined;
}

function commitDrag(options) {
  const { clip, edge, deltaFrames, laneTrackId } = options;
  const placed = findClip({ timeline: studio.timeline, clipId: clip.id });
  if (placed === undefined) return;
  const asset = assetById({ assets: studio.assets, assetId: clip.assetId });
  const longest =
    asset?.kind === "picture" || asset === undefined
      ? undefined
      : Math.round((asset.seconds ?? 0) * framesPerSecond);
  if (edge === undefined) {
    const raw = clip.start + deltaFrames;
    const start = snapped({ frame: raw, clipId: clip.id });
    const endSnap =
      snapped({ frame: raw + clip.duration, clipId: clip.id }) - clip.duration;
    const chosen = start !== raw ? start : endSnap;
    editTimeline({
      label: `Moved a clip ${secondsText(Math.abs(chosen - clip.start))}`,
      apply: (timeline) => {
        const outcome = moveClip({
          timeline,
          clipId: clip.id,
          start: Math.round(chosen),
          trackId: laneTrackId ?? placed.track.id,
        });
        if (outcome.kind === "overlap")
          showToast("Clips on one track cannot overlap. Drop it in a gap.");
        return outcome.kind === "done";
      },
    });
    return;
  }
  const edgeFrame = edge === "start" ? clip.start : endOf(clip);
  const delta =
    snapped({ frame: edgeFrame + deltaFrames, clipId: clip.id }) - edgeFrame;
  editTimeline({
    label: `Trimmed the ${edge} of a clip`,
    apply: (timeline) => {
      const outcome = trimClip({
        timeline,
        clipId: clip.id,
        edge,
        delta: Math.round(delta),
        longest,
      });
      if (outcome.kind === "overlap")
        showToast("That trim would cover the next clip.");
      return outcome.kind === "done";
    },
  });
}

function dragClip(options) {
  const { event, element, clip, edge } = options;
  const startX = event.clientX;
  const moved = { started: false, dx: 0 };
  element.setPointerCapture(event.pointerId);
  const left = element.offsetLeft;
  const width = element.offsetWidth;
  const onMove = (moveEvent) => {
    moved.dx = moveEvent.clientX - startX;
    if (!moved.started && Math.abs(moved.dx) < 3) return;
    if (!moved.started) startDrag();
    moved.started = true;
    element.dataset.dragging = "true";
    if (edge === undefined)
      element.style.transform = `translateX(${moved.dx}px)`;
    if (edge === "end")
      element.style.width = `${Math.max(4, width + moved.dx)}px`;
    if (edge === "start") {
      element.style.left = `${left + moved.dx}px`;
      element.style.width = `${Math.max(4, width - moved.dx)}px`;
    }
  };
  const onUp = (upEvent) => {
    element.removeEventListener("pointermove", onMove);
    element.removeEventListener("pointerup", onUp);
    endDrag();
    if (!moved.started) {
      change({});
      return;
    }
    element.style.visibility = "hidden";
    const lane = document
      .elementFromPoint(upEvent.clientX, upEvent.clientY)
      ?.closest(".lane");
    element.style.visibility = "";
    const sameKind =
      lane instanceof HTMLElement && lane.dataset.kind === element.dataset.kind;
    commitDrag({
      clip,
      edge,
      deltaFrames: (moved.dx / studio.pixelsPerSecond) * framesPerSecond,
      laneTrackId: sameKind ? lane.dataset.track : undefined,
    });
  };
  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerup", onUp);
}

export function bindTimelinePointer(root) {
  root.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const lanes = event.target.closest(".lanes");
    if (!(lanes instanceof HTMLElement)) return;
    const frame = frameAt({ lanes, clientX: event.clientX });
    if (event.target.closest("[data-ruler]") !== null) {
      rangeDrag({ event, lanes, frame, frameAt });
      return;
    }
    const element = event.target.closest(".clip");
    if (!(element instanceof HTMLElement)) {
      studio.selection = { clipIds: [], shotId: undefined };
      studio.range = undefined;
      seek(frame);
      change({});
      return;
    }
    const placed = findClip({
      timeline: studio.timeline,
      clipId: element.dataset.clip ?? "",
    });
    if (placed === undefined) return;
    if (studio.tool === "blade") {
      editTimeline({
        label: "Split a clip",
        apply: (timeline) =>
          splitClip({
            timeline,
            clipId: placed.clip.id,
            frame: Math.round(frame),
            idOf: nextId,
          }) !== undefined,
      });
      return;
    }
    selectClip({
      clipId: placed.clip.id,
      add: event.shiftKey || event.metaKey,
    });
    const edgeElement = event.target.closest(".edge");
    const edge =
      edgeElement instanceof HTMLElement ? edgeElement.dataset.edge : undefined;
    dragClip({ event, element, clip: placed.clip, edge });
  });
}
