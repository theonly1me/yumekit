import { isTyping } from "../cut/keys.js";
import { studio } from "../store.js";
import { setVariant, variants } from "./review.js";

function moveHighlight(picker) {
  const active = picker.querySelector(".proto-picker-item[data-active]");
  const highlight = picker.querySelector(".proto-picker-highlight");
  if (!(active instanceof HTMLElement) || !(highlight instanceof HTMLElement)) {
    return;
  }
  highlight.style.width = `${active.offsetWidth}px`;
  highlight.style.transform = `translateX(${active.offsetLeft}px)`;
}

function choose(variantId) {
  const url = new URL(window.location.href);
  url.searchParams.set(
    "v",
    String(variants.findIndex((variant) => variant.id === variantId) + 1),
  );
  window.history.replaceState(null, "", url);
  setVariant(variantId);
}

function hasChanges() {
  return studio.view === "cut" && (studio.review?.changes.length ?? 0) > 0;
}

export function renderPicker(picker) {
  picker.hidden = !hasChanges();
  picker.querySelectorAll(".proto-picker-item").forEach((item) => {
    const isActive =
      item.getAttribute("data-variant") === studio.changesVariant;
    item.toggleAttribute("data-active", isActive);
    if (isActive) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  });
  moveHighlight(picker);
}

export function bindPicker(picker) {
  picker.innerHTML = `<span class="proto-picker-highlight" aria-hidden="true"></span>${variants
    .map(
      (variant) =>
        `<button class="proto-picker-item" data-variant="${variant.id}" title="Show the lead's changes as ${variant.name.toLowerCase()}">${variant.name}</button>`,
    )
    .join("")}`;
  picker.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const item = event.target.closest(".proto-picker-item");
    const variantId = item?.getAttribute("data-variant");
    if (variantId) choose(variantId);
  });
  document.addEventListener("keydown", (event) => {
    if (!hasChanges() || isTyping(event.target)) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
      return;
    const variant = variants[Number(event.key) - 1];
    if (variant !== undefined) choose(variant.id);
  });
  const stored =
    variants[Number(new URL(window.location.href).searchParams.get("v")) - 1];
  if (stored !== undefined) studio.changesVariant = stored.id;
  requestAnimationFrame(() => {
    moveHighlight(picker);
    requestAnimationFrame(() => picker.setAttribute("data-ready", ""));
  });
}
