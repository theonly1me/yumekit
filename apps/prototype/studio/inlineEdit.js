import { chapterById, chapterNumber } from "./chapters/chapterFacts.js";
import { isRendering } from "./keepFocus.js";
import { notify, studio } from "./store.js";
import { escapeText } from "./text.js";

export function editableMarkup(options) {
  const { tag, field, owner = "", text, label, className = "" } = options;
  return `<${tag} class="editable ${className}" contenteditable="plaintext-only" role="textbox" aria-label="${label}" spellcheck="true" data-edit="${field}" data-owner="${owner}">${escapeText(text)}</${tag}>`;
}

export function chapterTextMarkup(chapter) {
  const paragraphs = chapter.paragraphs
    .map((paragraph) => `<p>${escapeText(paragraph)}</p>`)
    .join("");
  return `<div class="editable story-text" contenteditable="plaintext-only" role="textbox" aria-multiline="true" aria-label="Text of ${escapeText(chapter.name)}" spellcheck="true" data-edit="paragraphs" data-owner="${chapter.id}">${paragraphs}</div>`;
}

function paragraphsOf(element) {
  return element.innerText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

const owners = {
  title: () => studio.story,
  logline: () => studio.story,
  "chapter-name": (id) => chapterById(id),
  paragraphs: (id) => chapterById(id),
  "shot-title": (id) => studio.shots.find((shot) => shot.id === id),
  "version-name": (id) => studio.assets.find((asset) => asset.id === id),
};

const writers = {
  title: ({ owner, text }) => {
    owner.title = text;
  },
  logline: ({ owner, text }) => {
    owner.logline = text;
  },
  "chapter-name": ({ owner, text }) => {
    owner.name = text;
  },
  paragraphs: ({ owner, element }) => {
    owner.paragraphs = paragraphsOf(element);
  },
  "shot-title": ({ owner, text }) => {
    owner.title = text;
  },
  "version-name": ({ owner, text }) => {
    owner.name = text;
  },
};

const fallbacks = {
  title: () => "Untitled film",
  "chapter-name": (chapter) => `Chapter ${chapterNumber(chapter)}`,
  "shot-title": (shot) => `Shot ${shot.number}`,
  "version-name": (asset) => `Version ${asset.number}`,
};

function editedField(target) {
  if (!(target instanceof HTMLElement)) return undefined;
  const element = target.closest("[data-edit]");
  if (!(element instanceof HTMLElement)) return undefined;
  const field = element.dataset.edit ?? "";
  const owner = owners[field]?.(element.dataset.owner);
  const write = writers[field];
  if (owner === undefined || write === undefined) return undefined;
  return { element, field, owner, write };
}

function save(target) {
  const edited = editedField(target);
  if (edited === undefined) return undefined;
  const text = edited.element.innerText.replace(/\s+/g, " ").trim();
  edited.write({ ...edited, text });
  return { ...edited, text };
}

export function bindInlineEdit(root) {
  root.addEventListener("input", (event) => save(event.target));
  root.addEventListener("focusout", (event) => {
    const saved = save(event.target);
    if (saved === undefined || isRendering()) return;
    const fallback = fallbacks[saved.field];
    if (saved.text === "" && fallback !== undefined) {
      saved.write({ ...saved, text: fallback(saved.owner) });
    }
    notify();
  });
  root.addEventListener("keydown", (event) => {
    const edited = editedField(event.target);
    if (edited === undefined) return;
    const endsLine = event.key === "Enter" && edited.field !== "paragraphs";
    if (event.key === "Escape" || endsLine) {
      event.preventDefault();
      edited.element.blur();
    }
  });
}
