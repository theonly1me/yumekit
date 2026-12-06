import { setTheme, storedTheme } from "../theme.js";
import { bindActions, onClick } from "./actions.js";
import { renderBoard } from "./chapters/board.js";
import { bindInlineEdit } from "./inlineEdit.js";
import { bindDisclosure } from "./disclosure.js";
import "./shots/shotActions.js";
import { bindVersionPins } from "./shots/marks.js";
import "./cut/clipActions.js";
import { renderCut } from "./cut/cutView.js";
import { dragState } from "./cut/dragState.js";
import "./cut/fieldInputs.js";
import { bindCutKeys, bindMediaDrop, bindViewerPins } from "./cut/keys.js";
import { bindTimelinePointer } from "./cut/pointer.js";
import { bindWheelZoom } from "./cut/zoom.js";
import { bindEnterSends } from "./side/enterSends.js";
import { bindMediaDrag } from "./media/media.js";
import { outsideAgentProject } from "./seed/outsideAgent.js";
import { progressProject } from "./seed/progress.js";
import { firstStory } from "./seed/story.js";
import { renderConfirm, renderSheet } from "./sheets/sheets.js";
import { renderSide } from "./side/side.js";
import { renderStart } from "./start/start.js";
import { change, onChange, replaceProject, studio } from "./store.js";
import { renderStudioBar } from "./studioBar.js";
import { keepFocus } from "./keepFocus.js";

const element = (id) => document.getElementById(id);
const views = {
  start: renderStart,
  board: renderBoard,
  cut: renderCut,
};

const shownPlace = { key: "" };

function scrollToTopOnNewPlace() {
  const key = [studio.view, studio.chapterId, studio.startStep].join(":");
  if (key === shownPlace.key) return;
  shownPlace.key = key;
  element("view").scrollTop = 0;
  window.scrollTo(0, 0);
}

function render() {
  if (dragState.active) {
    dragState.pending = true;
    return;
  }
  keepFocus(() => {
    document.body.dataset.view = studio.view;
    renderStudioBar(element("studio-bar"));
    views[studio.view](element("view"));
    if (studio.view !== "start") renderSide(element("side"));
    renderSheet(element("sheet-root"));
    renderConfirm(element("confirm-root"));
  });
  const toast = element("toast");
  toast.textContent = studio.toast ?? "";
  toast.dataset.shown = String(studio.toast !== undefined);
  scrollToTopOnNewPlace();
}

onClick({
  "go-view": ({ data }) =>
    change({
      view: data.view,
      playing: false,
      watching: data.view === "cut" ? studio.watching : undefined,
    }),
  "jump-start": () =>
    change({
      view: "start",
      startStep: "idea",
      sheet: undefined,
      platformIds: ["youtube"],
      platformId: "youtube",
      length: "Let the AI decide",
      story: firstStory(),
    }),
  "jump-progress": () => {
    replaceProject(progressProject());
    change({
      view: "board",
      chapterId: "c2",
      sheet: undefined,
      story: firstStory(),
    });
  },
  "jump-cut": () => {
    replaceProject(progressProject());
    change({ view: "cut", sheet: undefined, story: firstStory() });
  },
  "jump-outside-agent": () => {
    replaceProject(outsideAgentProject());
    change({ view: "cut", sheet: undefined, story: firstStory() });
  },
});

const root = document.body;
bindActions(root);
bindInlineEdit(root);
bindDisclosure(root);
bindVersionPins(root);
bindTimelinePointer(root);
bindWheelZoom(root);
bindEnterSends(root);
bindViewerPins(root);
bindMediaDrag(root);
bindMediaDrop(root);
bindCutKeys();
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (studio.confirm !== undefined) change({ confirm: undefined });
  else if (studio.sheet !== undefined) change({ sheet: undefined });
});
element("theme").addEventListener("click", () =>
  setTheme(
    document.documentElement.dataset.theme === "dark" ? "light" : "dark",
  ),
);
setTheme(storedTheme());
const requested = new URL(window.location.href).searchParams.get("view");
if (requested === "board" || requested === "cut") studio.view = requested;
onChange(render);
render();
