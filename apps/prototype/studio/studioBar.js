import { stageOf } from "./shots/shotFacts.js";
import { editableMarkup } from "./inlineEdit.js";
import { destinationsText } from "./start/destinations.js";
import { studio } from "./store.js";
import { dollarsText, escapeText } from "./text.js";

function viewTab(options) {
  const { view, name, count } = options;
  const badge = count > 0 ? ` <span class="count">${count}</span>` : "";
  return `<button type="button" class="segment" data-action="go-view" data-view="${view}" aria-pressed="${studio.view === view}">${name}${badge}</button>`;
}

export function renderStudioBar(element) {
  if (studio.view === "start") {
    element.innerHTML = `<div class="bar-left"><button type="button" class="wordmark" data-action="jump-start">yumekit</button><span class="fact">A new film</span></div><div class="bar-right"><button type="button" data-action="open-settings">Settings</button></div>`;
    return;
  }
  const waiting = studio.shots.filter((shot) =>
    ["pick-picture", "pick-draft", "final"].includes(
      stageOf({ shot, assets: studio.assets }),
    ),
  ).length;
  const changes = studio.review?.changes.length ?? 0;
  const working =
    studio.activity === undefined
      ? ""
      : `<span class="working"><span class="pulse" aria-hidden="true"></span>${escapeText(studio.activity.label)}</span>`;
  element.innerHTML = `<div class="bar-left">
      <button type="button" class="wordmark" data-action="jump-start">yumekit</button>
      ${editableMarkup({ tag: "span", field: "title", text: studio.story.title, label: "Film name", className: "film-name" })}
      <span class="fact destinations-line">${escapeText(destinationsText())}</span>
    </div>
    <nav class="segments views" aria-label="Views">
      ${viewTab({ view: "board", name: "Board", count: waiting })}
      ${viewTab({ view: "cut", name: "Cut", count: changes })}
    </nav>
    <div class="bar-right">
      ${working}
      <span class="spend">${dollarsText(studio.spend.used)} of ${dollarsText(studio.spend.limit)}</span>
      <button type="button" data-action="open-history">History</button>
      <button type="button" data-action="open-settings">Settings</button>
      <button type="button" class="primary" data-action="open-export">Export</button>
    </div>`;
}
