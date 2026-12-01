import { editTimeline, redoEdit, undoEdit } from "../edits.js";
import { acceptsAsset, assetById, trackOf } from "../model/facts.js";
import { placeAsset } from "../model/operations.js";
import { openComposer } from "../side/notes.js";
import {
  change,
  framesPerSecond,
  nextId,
  showToast,
  studio,
} from "../store.js";
import { timeText } from "../text.js";
import { deleteSelected, splitAtPlayhead } from "./clipActions.js";
import { seek, togglePlay } from "./play.js";
import { clampZoom } from "./zoom.js";

export function isTyping(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

const zoomBy = (factor) =>
  change({
    pixelsPerSecond: clampZoom(studio.pixelsPerSecond * factor),
  });

const keyTable = {
  " ": () => togglePlay(),
  ArrowLeft: (event) =>
    seek(studio.playhead - (event.shiftKey ? framesPerSecond : 1)),
  ArrowRight: (event) =>
    seek(studio.playhead + (event.shiftKey ? framesPerSecond : 1)),
  s: () => splitAtPlayhead(),
  Backspace: (event) => deleteSelected({ ripple: event.shiftKey }),
  Delete: (event) => deleteSelected({ ripple: event.shiftKey }),
  m: () =>
    openComposer({
      target: { kind: "moment", frame: Math.round(studio.playhead) },
      label: `At ${timeText(studio.playhead)}`,
    }),
  v: () => change({ tool: "select" }),
  b: () => change({ tool: "blade" }),
  n: () => change({ snapping: !studio.snapping }),
  "=": () => zoomBy(1.5),
  "+": () => zoomBy(1.5),
  "-": () => zoomBy(1 / 1.5),
  Escape: () =>
    change({
      selection: { clipIds: [], shotId: undefined },
      range: undefined,
      composer: undefined,
      tool: "select",
    }),
};

export function bindCutKeys() {
  document.addEventListener("keydown", (event) => {
    if (
      studio.view !== "cut" ||
      studio.confirm !== undefined ||
      isTyping(event.target)
    )
      return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redoEdit();
      else undoEdit();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const handler =
      keyTable[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (handler === undefined) return;
    event.preventDefault();
    handler(event);
  });
}

export function bindViewerPins(root) {
  root.addEventListener("click", (event) => {
    if (
      !(event.target instanceof Element) ||
      event.target.closest("button") !== null
    )
      return;
    const frame = event.target.closest("[data-pin-target]");
    if (!(frame instanceof HTMLElement) || studio.playing) return;
    const rect = frame.getBoundingClientRect();
    const x =
      Math.round(((event.clientX - rect.left) / rect.width) * 100) / 100;
    const y =
      Math.round(((event.clientY - rect.top) / rect.height) * 100) / 100;
    openComposer({
      target: { kind: "pin", frame: Math.round(studio.playhead), x, y },
      label: `Pin at ${timeText(studio.playhead)}`,
    });
  });
}

export function bindMediaDrop(root) {
  root.addEventListener("dragover", (event) => {
    if (
      event.target instanceof Element &&
      event.target.closest(".lane") !== null
    )
      event.preventDefault();
  });
  root.addEventListener("drop", (event) => {
    if (!(event.target instanceof Element)) return;
    const lane = event.target.closest(".lane");
    const lanes = event.target.closest(".lanes");
    if (!(lane instanceof HTMLElement) || !(lanes instanceof HTMLElement))
      return;
    event.preventDefault();
    const asset = assetById({
      assets: studio.assets,
      assetId: event.dataTransfer?.getData("text/plain") ?? "",
    });
    const track = trackOf({
      timeline: studio.timeline,
      trackId: lane.dataset.track ?? "",
    });
    if (asset === undefined || track === undefined) return;
    if (!acceptsAsset({ track, asset })) {
      showToast(
        `A ${asset.kind} goes on the ${asset.kind === "clip" || asset.kind === "picture" ? "Video" : asset.kind} track.`,
      );
      return;
    }
    const start = Math.round(
      ((event.clientX - lanes.getBoundingClientRect().left) /
        studio.pixelsPerSecond) *
        framesPerSecond,
    );
    editTimeline({
      label: `Added ${asset.name ?? "a clip"}`,
      apply: (timeline) =>
        placeAsset({
          timeline,
          trackId: track.id,
          asset,
          start,
          idOf: nextId,
        }) !== undefined,
    });
  });
}
