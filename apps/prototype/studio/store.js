import { progressProject } from "./seed/progress.js";
import { firstSettings } from "./seed/settings.js";
import { firstStory } from "./seed/story.js";

const listeners = [];

export { framesPerSecond } from "./frames.js";

export const studio = {
  view: "start",
  startStep: "idea",
  platformId: "youtube",
  platformIds: ["youtube", "tiktok", "reel"],
  length: "Let the AI decide",
  story: firstStory(),
  settings: firstSettings(),
  chapterId: "c2",
  chapterTab: "shots",
  versionFilter: "all",
  newIds: [],
  scrollToFrame: undefined,
  sideTab: "chat",
  inspectorTab: "clip",
  sheet: undefined,
  selection: { clipIds: [], shotId: undefined },
  range: undefined,
  playhead: 0,
  playing: false,
  pixelsPerSecond: 22,
  tool: "select",
  snapping: true,
  mediaFilter: "all",
  captionStyle: "Full line",
  changesVariant: "highlights",
  review: undefined,
  composer: undefined,
  watching: undefined,
  scope: undefined,
  confirm: undefined,
  toast: undefined,
  activity: undefined,
  readyVideos: [],
  undo: [],
  redo: [],
  ...progressProject(),
};

export function watchedChange() {
  const index = studio.history.findIndex(
    (entry) => entry.id === studio.watching,
  );
  const entry = studio.history[index];
  const before = studio.history[index - 1];
  return entry === undefined || before === undefined
    ? undefined
    : { entry, timeline: before.timeline };
}

export function shownTimeline() {
  return watchedChange()?.timeline ?? studio.timeline;
}

export function onChange(listener) {
  listeners.push(listener);
}

export function notify() {
  listeners.forEach((listener) => listener());
}

export function change(patch) {
  Object.assign(studio, patch);
  notify();
}

export function replaceProject(project) {
  Object.assign(studio, project, {
    selection: { clipIds: [], shotId: undefined },
    range: undefined,
    playhead: 0,
    playing: false,
    review: undefined,
    composer: undefined,
    watching: undefined,
    scope: undefined,
    confirm: undefined,
    activity: undefined,
    readyVideos: [],
    newIds: [],
    undo: [],
    redo: [],
  });
  studio.settings.own = undefined;
  studio.spend = { ...studio.spend, limit: studio.settings.every.budget };
  notify();
}

let toastTimer;

export function showToast(text) {
  clearTimeout(toastTimer);
  studio.toast = text;
  notify();
  toastTimer = setTimeout(() => change({ toast: undefined }), 2600);
}

export function nextId(prefix) {
  studio.counter += 1;
  return `${prefix}${studio.counter}`;
}
