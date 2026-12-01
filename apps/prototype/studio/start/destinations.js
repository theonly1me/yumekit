import { onClick } from "../actions.js";
import { lengths, platforms } from "../cut/platforms.js";
import { notify, showToast, studio } from "../store.js";

function shapeMarkup(platform) {
  const scale = 22 / Math.max(platform.width, platform.height);
  return `<span class="shape-box" aria-hidden="true"><span class="shape" style="width:${Math.round(platform.width * scale)}px;height:${Math.round(platform.height * scale)}px"></span></span>`;
}

function platformMarkup(platform) {
  const picked = studio.platformIds.includes(platform.id);
  return `<button type="button" class="destination" data-action="toggle-platform" data-platform="${platform.id}" aria-pressed="${picked}">
    ${shapeMarkup(platform)}
    <span><strong>${platform.name}</strong><em>${platform.ratio}, ${platform.width} x ${platform.height}</em></span>
  </button>`;
}

export function destinationsMarkup() {
  const lengthChips = lengths
    .map(
      (length) =>
        `<button type="button" class="chip" data-action="pick-length" data-length="${length}" aria-pressed="${length === studio.length}">${length}</button>`,
    )
    .join("");
  return `<section class="destinations" aria-label="Where it goes, and how long">
    <h2>Where will it go?</h2>
    <p class="fact">Pick one or more. You get one video for each, in its own shape.</p>
    <div class="destination-grid">${platforms.map(platformMarkup).join("")}</div>
    <h2>How long?</h2>
    <div class="chips">${lengthChips}</div>
  </section>`;
}

export function destinationsText() {
  const names = platforms
    .filter((platform) => studio.platformIds.includes(platform.id))
    .map((platform) => platform.name)
    .join(", ");
  const length =
    studio.length === "Let the AI decide"
      ? "the lead picks the length"
      : studio.length;
  return `${names}, ${length}`;
}

onClick({
  "toggle-platform": ({ data }) => {
    const ids = studio.platformIds;
    if (ids.includes(data.platform)) {
      if (ids.length === 1) {
        showToast("Pick at least one place for the film.");
        return;
      }
      studio.platformIds = ids.filter((id) => id !== data.platform);
    } else {
      studio.platformIds = [...ids, data.platform];
    }
    if (!studio.platformIds.includes(studio.platformId)) {
      studio.platformId = studio.platformIds[0];
    }
    notify();
  },
  "pick-length": ({ data }) => {
    studio.length = data.length;
    notify();
  },
});
