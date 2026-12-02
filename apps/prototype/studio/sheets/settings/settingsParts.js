import { escapeText } from "../../text.js";

export function segmentsMarkup(options) {
  const { label, field, choices, current } = options;
  const buttons = choices
    .map(
      ([id, name]) =>
        `<button type="button" class="segment" data-action="set-setting" data-field="${field}" data-value="${id}" aria-pressed="${id === current}">${escapeText(name)}</button>`,
    )
    .join("");
  return `<span class="segments wrap" role="group" aria-label="${label}">${buttons}</span>`;
}

export function rowMarkup(options) {
  const { name, about, control } = options;
  return `<div class="setting-row"><div><strong>${name}</strong><p class="fact">${about}</p></div>${control}</div>`;
}

export function switchMarkup(options) {
  const { field, isOn, name, about, action = "toggle-setting" } = options;
  return rowMarkup({
    name,
    about,
    control: `<button type="button" class="switch-button" role="switch" aria-checked="${isOn}" aria-label="${name}" data-action="${action}" data-field="${field}">${isOn ? "On" : "Off"}</button>`,
  });
}

export function stepperMarkup(options) {
  const { action, value, lowerOff, name, attributes = "" } = options;
  return `<span class="stepper">
    <button type="button" data-action="${action}" ${attributes} data-step="-1" aria-label="Lower the ${name}" ${lowerOff ? "disabled" : ""}>-</button>
    <output aria-live="polite">${value}</output>
    <button type="button" data-action="${action}" ${attributes} data-step="1" aria-label="Raise the ${name}">+</button>
  </span>`;
}
