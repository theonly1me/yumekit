function textOffset(element) {
  const selection = window.getSelection();
  if (selection === null || selection.rangeCount === 0) return 0;
  const caret = selection.getRangeAt(0);
  const before = document.createRange();
  before.selectNodeContents(element);
  before.setEnd(caret.endContainer, caret.endOffset);
  return before.toString().length;
}

export function editedCaret(active) {
  if (!(active instanceof HTMLElement) || active.dataset.edit === undefined)
    return undefined;
  return {
    key: `[data-edit="${active.dataset.edit}"][data-owner="${active.dataset.owner ?? ""}"]`,
    offset: textOffset(active),
  };
}

function placeCaret(options) {
  const { element, offset } = options;
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const left = { count: offset };
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const length = node.textContent?.length ?? 0;
    if (length >= left.count) {
      window.getSelection()?.collapse(node, left.count);
      return;
    }
    left.count -= length;
  }
  window.getSelection()?.selectAllChildren(element);
  window.getSelection()?.collapseToEnd();
}

export function restoreCaret(saved) {
  if (saved === undefined) return;
  const element = document.querySelector(saved.key);
  if (!(element instanceof HTMLElement)) return;
  element.focus();
  placeCaret({ element, offset: saved.offset });
}
