import { notify, showToast, studio } from "./store.js";

function nowText() {
  const time = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `Today, ${time}`;
}

export function recordVersion(options) {
  const { by, summary } = options;
  const last = studio.history.at(-1);
  if (by === "you" && last?.by === "you" && last.open) {
    last.edits += 1;
    last.summary = `${last.edits} edits by hand, last: ${summary}`;
    last.timeline = structuredClone(studio.timeline);
    last.at = nowText();
    return;
  }
  if (last !== undefined) last.open = false;
  studio.history.push({
    id: `h${studio.history.length + 1}`,
    number: studio.history.length + 1,
    by,
    summary: by === "you" ? `1 edit by hand: ${summary}` : summary,
    edits: 1,
    open: by === "you",
    at: nowText(),
    timeline: structuredClone(studio.timeline),
  });
}

export function editTimeline(options) {
  const { label, apply } = options;
  if (studio.watching !== undefined) {
    showToast("You are watching an older version. Go back to the cut to edit.");
    return false;
  }
  const before = structuredClone(studio.timeline);
  const outcome = apply(studio.timeline);
  if (outcome === false) {
    studio.timeline = before;
    notify();
    return false;
  }
  studio.undo.push({ label, timeline: before });
  studio.redo = [];
  recordVersion({ by: "you", summary: label });
  notify();
  return true;
}

function swap(options) {
  const { from, to, verb } = options;
  const step = from.pop();
  if (step === undefined) {
    showToast(`Nothing to ${verb.toLowerCase()}`);
    return;
  }
  to.push({ label: step.label, timeline: structuredClone(studio.timeline) });
  studio.timeline = step.timeline;
  studio.selection = { clipIds: [], shotId: undefined };
  showToast(`${verb}: ${step.label}`);
}

export function undoEdit() {
  swap({ from: studio.undo, to: studio.redo, verb: "Undid" });
}

export function redoEdit() {
  swap({ from: studio.redo, to: studio.undo, verb: "Redid" });
}
