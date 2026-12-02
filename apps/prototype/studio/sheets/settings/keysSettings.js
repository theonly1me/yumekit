import { mediaTools } from "../../../aiTools.js";
import { studio } from "../../store.js";

function stateText(tool) {
  if (tool.steps === undefined) return "Ready, no key needed";
  if (studio.settings.keys[tool.id]) return "Ready, key saved here";
  return studio.settings.gateway === undefined
    ? "Needs a key"
    : "Uses the gateway";
}

function detailMarkup(tool) {
  if (tool.steps === undefined) {
    return `<p class="fact">This tool runs on this computer and needs no key.</p>`;
  }
  if (studio.settings.keys[tool.id]) {
    return `<p class="fact">The ${tool.keyName} is saved on this computer.</p>
      <div class="row-end"><button type="button" data-action="remove-key" data-tool="${tool.id}">Remove the key</button></div>`;
  }
  const steps = tool.steps.map((step) => `<li>${step}</li>`).join("");
  return `<ol class="key-steps">${steps}</ol>
    <label class="field">${tool.keyName} or 1Password reference<input type="password" id="key-${tool.id}" data-keep="true" autocomplete="off" placeholder="Paste the key" /></label>
    <div class="row-end"><button type="button" class="primary" data-action="save-key" data-tool="${tool.id}">Save the key</button></div>`;
}

function toolMarkup(tool) {
  const isOpen = studio.settings.openTool === tool.id;
  return `<li class="tool-row" data-ready="${stateText(tool).startsWith("Ready")}">
      <button type="button" class="tool-head" data-action="open-tool" data-tool="${tool.id}" aria-expanded="${isOpen}">
        <span><strong>${tool.name}</strong><em>${tool.makes}</em></span>
        <span class="tool-state">${stateText(tool)}</span>
      </button>
      ${isOpen ? `<div class="tool-detail">${detailMarkup(tool)}</div>` : ""}
    </li>`;
}

export function keysSettingsMarkup() {
  return `<section class="setting-group">
      <h3>Media tools and keys</h3>
      <p class="fact">Each tool makes media with your own account. Keys stay on this computer. yumekit asks for a key only when you first use a tool.</p>
      <ul class="tool-list">${mediaTools.map(toolMarkup).join("")}</ul>
      <p class="fact">Set up in media-tools.json. <button type="button" class="link" data-action="add-tool">Add another tool</button></p>
    </section>
    <section class="setting-group">
      <h3>Use an agent in your own terminal</h3>
      <p class="fact">No agent is connected yet. Give this prompt to an agent that already runs, and it can work on this project with yumekit's tools.</p>
      <div class="row-end"><button type="button" data-action="copy-agent-prompt">Copy the prompt</button></div>
    </section>`;
}
