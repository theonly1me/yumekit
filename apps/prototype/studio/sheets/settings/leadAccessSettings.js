import { onClick } from "../../actions.js";
import { folderSuggestions } from "../../seed/videoChoices.js";
import { notify, showToast, studio } from "../../store.js";
import { escapeText } from "../../text.js";

function nameOf(folder) {
  return folder.split("/").filter(Boolean).at(-1) ?? folder;
}

function removableMarkup(options) {
  const { text, action, key, value } = options;
  const shown = escapeText(text);
  return `<li class="setting-row lead-item"><span class="lead-path" title="${shown}">${shown}</span><button type="button" data-action="${action}" data-${key}="${escapeText(value)}" aria-label="Remove ${shown}">Remove</button></li>`;
}

function foldersMarkup() {
  const folders = studio.settings.folders;
  const suggestions = folderSuggestions.filter(
    (folder) => !folders.includes(folder),
  );
  const list =
    folders.length === 0
      ? `<p class="fact">No folders yet.</p>`
      : `<ul class="lead-list" aria-label="Folders the lead may read">${folders
          .map((folder) =>
            removableMarkup({
              text: folder,
              action: "remove-folder",
              key: "folder",
              value: folder,
            }),
          )
          .join("")}</ul>`;
  const chips = suggestions
    .map(
      (folder) =>
        `<button type="button" class="chip" data-action="add-folder" data-folder="${folder}" title="${folder}">${nameOf(folder)}</button>`,
    )
    .join("");
  return `<div class="lead-access">
      <h4>Folders the lead may read</h4>
      <p class="fact">The lead reads this project without asking. It reads these folders without asking too. For any other file on this computer, it asks you first.</p>
      ${list}
      <label class="field" for="lead-folder">Add a folder</label>
      <span class="lead-add"><input id="lead-folder" type="text" data-keep="true" spellcheck="false" autocomplete="off" placeholder="~/Movies" /><button type="button" data-action="add-folder">Add</button></span>
      ${chips === "" ? "" : `<div class="lead-suggestions" role="group" aria-label="Pick a folder"><span class="fact">Or pick one</span>${chips}</div>`}
    </div>`;
}

function rulesMarkup() {
  const rules = studio.settings.rules;
  if (rules.length === 0) return "";
  return `<div class="lead-access">
      <h4>Allowed for this project</h4>
      <p class="fact">You picked Allow for this project on these cards. The lead does them without asking.</p>
      <ul class="lead-list" aria-label="Allowed for this project">${rules
        .map((rule) =>
          removableMarkup({
            text: rule.text,
            action: "remove-rule",
            key: "rule",
            value: rule.id,
          }),
        )
        .join("")}</ul>
    </div>`;
}

export function leadAccessMarkup() {
  return `${foldersMarkup()}${rulesMarkup()}`;
}

function typedFolder() {
  const field = document.getElementById("lead-folder");
  if (!(field instanceof HTMLInputElement)) return "";
  const typed = field.value.trim();
  field.value = "";
  return typed;
}

onClick({
  "add-folder": ({ data }) => {
    const folder = data.folder ?? typedFolder();
    if (folder === "") return;
    if (studio.settings.folders.includes(folder)) {
      showToast("That folder is in the list.");
      return;
    }
    studio.settings.folders.push(folder);
    notify();
  },
  "remove-folder": ({ data }) => {
    studio.settings.folders = studio.settings.folders.filter(
      (folder) => folder !== data.folder,
    );
    notify();
  },
  "remove-rule": ({ data }) => {
    studio.settings.rules = studio.settings.rules.filter(
      (rule) => rule.id !== data.rule,
    );
    notify();
  },
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) {
    return;
  }
  if (event.target.id !== "lead-folder") return;
  event.preventDefault();
  document
    .querySelector('[data-action="add-folder"]:not([data-folder])')
    ?.click();
});
