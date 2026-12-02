import { chapterOfShot } from "../chapters/chapterFacts.js";
import { onClick } from "../actions.js";
import { sendNotes } from "../lead/answerNotes.js";
import { change, notify, studio } from "../store.js";
import { countText, escapeText, rangeText, timeText } from "../text.js";

export function targetText(target) {
  if (target.kind === "range" && target.clipId !== undefined) {
    return `The clip from ${rangeText(target)}`;
  }
  if (target.kind === "range") return rangeText(target);
  if (target.kind === "moment") return `At ${timeText(target.frame)}`;
  if (target.kind === "pin") return `Pin at ${timeText(target.frame)}`;
  const shot = studio.shots.find((each) => each.id === target.shotId);
  return `Shot ${shot?.number ?? ""}`;
}

export function openComposer(options) {
  const { target, label } = options;
  change({ composer: { target, label }, sideTab: "notes" });
  requestAnimationFrame(() => document.getElementById("note-text")?.focus());
}

export function addNote(options) {
  const { target, text } = options;
  const number = studio.notes.length + 1;
  studio.notes.push({ id: `n${number}`, number, target, text, state: "draft" });
}

function composerMarkup() {
  const composer = studio.composer;
  if (composer === undefined) {
    return `<p class="fact side-hint">Press M in the cut to note the moment at the playhead. Drag on the time ruler to note a range. Click the picture to pin a spot. On the board, use Note on a shot.</p>`;
  }
  return `<form class="composer" data-form="note">
    <p class="composer-target">${escapeText(composer.label)}</p>
    <textarea id="note-text" rows="1" placeholder="What should change here?"></textarea>
    <div class="row-end">
      <button type="button" data-action="cancel-note">Cancel</button>
      <button type="submit" class="primary">Add note</button>
    </div>
  </form>`;
}

function noteMarkup(note) {
  const time =
    note.target.kind === "shot"
      ? ""
      : `data-frame="${note.target.frame ?? note.target.start}"`;
  const answer =
    note.answer === undefined
      ? ""
      : `<p class="note-answer"><span>Lead</span>${escapeText(note.answer)}</p>`;
  const remove =
    note.state === "draft"
      ? `<button type="button" class="quiet" data-action="remove-note" data-note="${note.id}">Remove</button>`
      : "";
  return `<li class="note" data-state="${note.state}">
    <button type="button" class="note-target" data-action="go-to-note" data-note="${note.id}" ${time}>${note.number}. ${escapeText(targetText(note.target))}</button>
    <p>${escapeText(note.text)}</p>
    ${answer}
    ${remove}
  </li>`;
}

export function renderNotes(element) {
  const drafts = studio.notes.filter((note) => note.state === "draft");
  const others = studio.notes
    .filter((note) => note.state !== "draft")
    .reverse();
  const send =
    drafts.length === 0
      ? ""
      : `<div class="side-foot"><button type="button" class="primary wide" data-action="send-notes">Send ${countText({ count: drafts.length, one: "note", many: "notes" })} to the lead</button><p class="fact">The lead changes this same cut, and only what each note names.</p></div>`;
  element.innerHTML = `${composerMarkup()}
    <ol class="note-list">${[...drafts, ...others].map(noteMarkup).join("")}</ol>
    ${send}`;
  element
    .querySelector('[data-form="note"]')
    ?.addEventListener("submit", (event) => {
      event.preventDefault();
      const field = document.getElementById("note-text");
      const text = field?.value.trim() ?? "";
      if (field === null || text === "" || studio.composer === undefined)
        return;
      field.value = "";
      addNote({ target: studio.composer.target, text });
      change({ composer: undefined, range: undefined });
    });
}

onClick({
  "cancel-note": () => {
    const field = document.getElementById("note-text");
    if (field !== null) field.value = "";
    change({ composer: undefined, range: undefined });
  },
  "remove-note": ({ data }) => {
    studio.notes = studio.notes.filter((note) => note.id !== data.note);
    notify();
  },
  "send-notes": () => sendNotes(),
  "go-to-note": ({ data }) => {
    const note = studio.notes.find((each) => each.id === data.note);
    if (note === undefined) return;
    if (note.target.kind === "shot") {
      const shot = studio.shots.find((each) => each.id === note.target.shotId);
      change({
        view: "board",
        chapterId: shot === undefined ? undefined : chapterOfShot(shot)?.id,
        chapterTab: "shots",
        selection: { clipIds: [], shotId: note.target.shotId },
      });
      return;
    }
    change({ view: "cut", playhead: note.target.frame ?? note.target.start });
  },
});
