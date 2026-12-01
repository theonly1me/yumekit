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

export function keepFocus(render) {
  const values = keptIds
    .map((id) => document.getElementById(id))
    .filter((field) => field instanceof HTMLTextAreaElement)
    .map((field) => ({ id: field.id, value: field.value }));
  const key = focusKey(document.activeElement);
  const active = document.activeElement;
  const selection =
    active instanceof HTMLTextAreaElement
      ? { start: active.selectionStart, end: active.selectionEnd }
      : undefined;
  render();
  values.forEach(({ id, value }) => {
    const field = document.getElementById(id);
    if (field instanceof HTMLTextAreaElement && value !== "")
      field.value = value;
  });
  if (key === undefined) return;
  const next = document.querySelector(key);
  if (!(next instanceof HTMLElement) || next === document.activeElement) return;
  next.focus();
  if (selection !== undefined && next instanceof HTMLTextAreaElement) {
    next.setSelectionRange(selection.start, selection.end);
  }
}
