import { onClick } from "../actions.js";
import { recordVersion } from "../edits.js";
import { change, showToast, studio } from "../store.js";
import { escapeText } from "../text.js";

export function historyMarkup() {
  const entries = [...studio.history]
    .reverse()
    .map((entry) => {
      const isCurrent = entry === studio.history.at(-1);
      return `<li class="version-row" data-by="${entry.by}">
        <span class="version-number">${entry.number}</span>
        <div class="version-text">
          <strong>${entry.by === "lead" ? "By the lead" : "By you"}${isCurrent ? ", the cut now" : ""}</strong>
          <p>${escapeText(entry.summary)}</p>
          <span class="fact">${entry.at}</span>
        </div>
        ${isCurrent ? "" : `<div class="row-end"><button type="button" data-action="watch-version" data-version="${entry.id}">Watch</button><button type="button" data-action="restore-version" data-version="${entry.id}">Restore</button></div>`}
      </li>`;
    })
    .join("");
  return `<h2>History of the cut</h2>
    <p class="fact">Every change by you or the lead makes a version. Watch any version, or restore it. Restore makes a new version, so nothing is lost.</p>
    <ol class="versions-list">${entries}</ol>`;
}

const versionOf = (versionId) =>
  studio.history.find((entry) => entry.id === versionId);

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
  "restore-version": ({ data }) => {
    const entry = versionOf(data.version);
    if (entry === undefined) return;
    studio.undo.push({
      label: `Restored version ${entry.number}`,
      timeline: structuredClone(studio.timeline),
    });
    studio.timeline = structuredClone(entry.timeline);
    studio.watching = undefined;
    studio.sheet = undefined;
    studio.review = undefined;
    recordVersion({
      by: "you",
      summary: `Restored version ${entry.number}`,
      separate: true,
    });
    showToast(
      `Version ${entry.number} is the cut again. Undo brings back the one before.`,
    );
  },
});
