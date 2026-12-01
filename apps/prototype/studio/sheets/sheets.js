import { onClick } from "../actions.js";
import { historyMarkup } from "../history/history.js";
import { change, notify, studio } from "../store.js";
import { escapeText } from "../text.js";
import { exportMarkup } from "./export.js";
import { settingsMarkup } from "./settings/index.js";

const sheets = {
  history: historyMarkup,
  settings: settingsMarkup,
  export: exportMarkup,
};

const shown = { sheet: undefined, confirm: undefined };

export function renderSheet(element) {
  const markup = studio.sheet === undefined ? undefined : sheets[studio.sheet];
  element.hidden = markup === undefined;
  if (markup === undefined) {
    shown.sheet = undefined;
    return;
  }
  const content = element.querySelector(".sheet-content");
  if (shown.sheet === studio.sheet && content !== null) {
    content.innerHTML = markup();
    return;
  }
  shown.sheet = studio.sheet;
  element.innerHTML = `<div class="sheet-backdrop" data-action="close-sheet"></div>
    <aside class="sheet" role="dialog" aria-modal="true">
      <button type="button" class="sheet-close" data-action="close-sheet">Close</button>
      <div class="sheet-content">${markup()}</div>
    </aside>`;
}

export function renderConfirm(element) {
  const confirm = studio.confirm;
  element.hidden = confirm === undefined;
  if (shown.confirm === confirm) return;
  shown.confirm = confirm;
  if (confirm === undefined) {
    element.innerHTML = "";
    return;
  }
  const yes =
    confirm.yes === undefined
      ? ""
      : `<button type="button" class="primary${confirm.kind === "danger" ? " danger" : ""}" data-action="confirm-yes">${escapeText(confirm.yes)}</button>`;
  element.innerHTML = `<div class="sheet-backdrop" data-action="confirm-no"></div>
    <div class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <h2 id="confirm-title">${escapeText(confirm.title)}</h2>
      <p>${escapeText(confirm.body)}</p>
      <div class="row-end"><button type="button" data-action="confirm-no">${confirm.yes === undefined ? "Close" : "Cancel"}</button>${yes}</div>
    </div>`;
  element.querySelector(".confirm .primary, .confirm button")?.focus();
}

onClick({
  "close-sheet": () => change({ sheet: undefined }),
  "open-export": () => change({ sheet: "export" }),
  "confirm-no": () => change({ confirm: undefined }),
  "confirm-yes": () => {
    const confirm = studio.confirm;
    studio.confirm = undefined;
    confirm?.onYes();
    notify();
  },
});
