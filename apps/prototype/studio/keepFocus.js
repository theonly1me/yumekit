import { editedCaret, restoreCaret } from "./editableCaret.js";

const keptIds = ["ask-text", "note-text", "idea-text"];

function focusKey(active) {
  if (!(active instanceof HTMLElement)) return undefined;
  if (active.id !== "") return `#${active.id}`;
  const input =
    active.getAttribute("data-input") ?? active.getAttribute("data-change");
  if (input === null) return undefined;
  const field = active.getAttribute("data-field");
  return field === null
    ? `[data-change="${input}"]`
    : `[data-field="${field}"]`;
}

function isKeptField(element) {
  return (
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLInputElement
  );
}

function isTextField(element) {
  return (
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement && element.type === "text")
  );
}

const renderState = { active: false };

export function isRendering() {
  return renderState.active;
}

export function keepFocus(render) {
  const caret = editedCaret(document.activeElement);
  const values = [
    ...keptIds.map((id) => document.getElementById(id)),
    ...document.querySelectorAll("[data-keep]"),
  ]
    .filter(isKeptField)
    .map((field) => ({ id: field.id, value: field.value }));
  const key = focusKey(document.activeElement);
  const active = document.activeElement;
  const selection = isTextField(active)
    ? { start: active.selectionStart, end: active.selectionEnd }
    : undefined;
  renderState.active = true;
  render();
  renderState.active = false;
  restoreCaret(caret);
  values.forEach(({ id, value }) => {
    const field = document.getElementById(id);
    if (isKeptField(field) && value !== "") field.value = value;
  });
  if (key === undefined) return;
  const next = document.querySelector(key);
  if (!(next instanceof HTMLElement) || next === document.activeElement) return;
  next.focus();
  if (selection !== undefined && isTextField(next)) {
    next.setSelectionRange(selection.start, selection.end);
  }
}
