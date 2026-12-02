import { reviewStripMarkup } from "../changes/reviewStrip.js";
import { endFrame } from "../model/facts.js";
import { shownTimeline, studio, watchedChange } from "../store.js";
import { escapeText, timeText } from "../text.js";
import { mediaListMarkup } from "../media/media.js";
import { inspectorMarkup } from "./inspector.js";
import { chosenPlatforms } from "./platforms.js";
import { chapterBarMarkup } from "./chapterFocus.js";
import { pixelsOf, tracksMarkup } from "./timeline.js";
import { viewerMarkup } from "./viewer.js";

function toolButton(options) {
  const { action, text, pressed, key, data = "" } = options;
  const keyHint = key === undefined ? "" : `<kbd>${key}</kbd>`;
  const state = pressed === undefined ? "" : `aria-pressed="${pressed}"`;
  return `<button type="button" class="tool" data-action="${action}" ${data} ${state}>${text}${keyHint}</button>`;
}

function transportMarkup() {
  const platformsMarkup = chosenPlatforms(studio.platformIds)
    .map(
      (platform) =>
        `<button type="button" class="segment" data-action="pick-platform" data-platform="${platform.id}" aria-pressed="${platform.id === studio.platformId}">${platform.name} <span>${platform.ratio}</span></button>`,
    )
    .join("");
  return `<div class="transport">
    ${toolButton({ action: "toggle-play", text: studio.playing ? "Pause" : "Play", key: "Space" })}
    <span class="clock" data-clock="true">${timeText(studio.playhead)} <span>of ${timeText(endFrame(shownTimeline()))}</span></span>
    <div class="segments" role="group" aria-label="Platform">${platformsMarkup}</div>
  </div>`;
}

function toolsMarkup() {
  const hasScope =
    studio.selection.clipIds.length > 0 || studio.range !== undefined;
  return `<div class="timeline-tools">
    ${toolButton({ action: "pick-tool", data: 'data-tool="select"', text: "Select", pressed: studio.tool === "select", key: "V" })}
    ${toolButton({ action: "pick-tool", data: 'data-tool="blade"', text: "Split", pressed: studio.tool === "blade", key: "B" })}
    ${toolButton({ action: "toggle-snap", text: "Snap", pressed: studio.snapping, key: "N" })}
    <span class="tool-gap"></span>
    ${toolButton({ action: "undo", text: "Undo", key: "⌘Z" })}
    ${toolButton({ action: "redo", text: "Redo", key: "⇧⌘Z" })}
    <span class="tool-gap"></span>
    ${toolButton({ action: "zoom", data: 'data-step="-1"', text: "Zoom out", key: "−" })}
    ${toolButton({ action: "zoom", data: 'data-step="1"', text: "Zoom in", key: "+" })}
    <span class="tool-spacer"></span>
    ${toolButton({ action: "note-here", text: `Note at ${timeText(studio.playhead)}`, key: "M" })}
    <button type="button" class="tool" data-action="note-clip" ${studio.selection.clipIds.length === 1 ? "" : "disabled"}>Note on this clip</button>
    <button type="button" class="tool" data-action="ask-about-selection" ${hasScope ? "" : "disabled"}>Ask the lead about this</button>
  </div>`;
}

function watchingMarkup() {
  const entry = watchedChange()?.entry;
  if (entry === undefined) return "";
  return `<div class="watching-bar"><p>You are watching the cut before this change: ${escapeText(entry.summary)}</p><button type="button" data-action="stop-watching">Back to the cut</button><button type="button" class="primary" data-action="restore-version" data-version="${entry.id}">Restore this version</button></div>`;
}

export function renderCut(element) {
  const scroll = element.querySelector("[data-lanes-scroll]");
  const scrollLeft = scroll?.scrollLeft ?? 0;
  element.innerHTML = `<div class="cut" data-tool="${studio.tool}">
    ${watchingMarkup()}
    <div class="cut-top">
      <div class="viewer-column">
        <div data-viewer="true">${viewerMarkup()}</div>
        ${transportMarkup()}
      </div>
      <aside class="inspector" aria-label="Inspector">
        <div class="segments">
          <button type="button" class="segment" data-action="inspector-tab" data-tab="clip" aria-pressed="${studio.inspectorTab === "clip"}">Selected</button>
          <button type="button" class="segment" data-action="inspector-tab" data-tab="media" aria-pressed="${studio.inspectorTab === "media"}">Media</button>
        </div>
        ${studio.inspectorTab === "media" ? `<p class="fact">Drag a file onto a track.</p>${mediaListMarkup({ compact: true })}` : inspectorMarkup()}
      </aside>
    </div>
    ${reviewStripMarkup()}
    <section class="timeline" aria-label="Timeline">
      ${chapterBarMarkup()}
      ${toolsMarkup()}
      ${tracksMarkup()}
    </section>
  </div>`;
  const next = element.querySelector("[data-lanes-scroll]");
  if (next === null) return;
  next.scrollLeft =
    studio.scrollToFrame === undefined
      ? scrollLeft
      : Math.max(0, pixelsOf(studio.scrollToFrame) - 40);
  studio.scrollToFrame = undefined;
}
