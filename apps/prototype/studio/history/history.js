import { onClick } from "../actions.js";
import { recordVersion } from "../edits.js";
import { change, showToast, studio } from "../store.js";
import { escapeText } from "../text.js";

const entryOf = (versionId) =>
  studio.history.find((entry) => entry.id === versionId);

function versionBefore(entry) {
  return studio.history[studio.history.indexOf(entry) - 1];
}

function actionsOf(entry) {
  if (entry.undone) return `<span class="fact">Undone</span>`;
  if (versionBefore(entry) === undefined) return "";
  return `<div class="row-end"><button type="button" class="link" data-action="watch-version" data-version="${entry.id}">Watch the cut before</button><button type="button" class="link" data-action="go-back-before" data-version="${entry.id}">Go back to before this change</button></div>`;
}

export function historyMarkup() {
  const entries = [...studio.history]
    .reverse()
    .map(
      (
        entry,
      ) => `<li class="version-row" data-by="${entry.by}" data-undone="${entry.undone === true}">
        <div class="version-text">
          <span class="fact">${entry.at} ${entry.by === "lead" ? "The lead" : "You"}</span>
          <p>${escapeText(entry.summary)}</p>
        </div>
        ${actionsOf(entry)}
      </li>`,
    )
    .join("");
  const count = studio.history.length;
  return `<h2>History of the cut, ${count} ${count === 1 ? "change" : "changes"}</h2>
    <p class="fact">Watch the cut before any change, and restore it as a new change. Going back to before a change also undoes each later change.</p>
    <ol class="versions-list">${entries}</ol>`;
}

function applyBefore(entry) {
  const before = versionBefore(entry);
  if (before === undefined) return false;
  studio.undo.push({
    label: `Went back to before: ${entry.summary}`,
    timeline: structuredClone(studio.timeline),
  });
  studio.timeline = structuredClone(before.timeline);
  studio.watching = undefined;
  studio.sheet = undefined;
  studio.review = undefined;
  return true;
}

onClick({
  "open-history": () => change({ sheet: "history" }),
  "watch-version": ({ data }) =>
    change({
      watching: data.version,
      sheet: undefined,
      view: "cut",
      playing: false,
    }),
  "stop-watching": () => change({ watching: undefined }),
  "go-back-before": ({ data }) => {
    const entry = entryOf(data.version);
    if (entry === undefined || !applyBefore(entry)) return;
    studio.history.slice(studio.history.indexOf(entry)).forEach((later) => {
      later.undone = true;
    });
    showToast("The cut went back. Undo brings back the changes.");
  },
  "restore-version": ({ data }) => {
    const entry = entryOf(data.version);
    if (entry === undefined || !applyBefore(entry)) return;
    recordVersion({
      by: "you",
      summary: `Went back to the version before: ${entry.summary}`,
      separate: true,
    });
    showToast(
      "The cut is the earlier version again. Undo brings back the newer one.",
    );
  },
});
