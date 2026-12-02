import { onClick } from "../actions.js";
import { needsReframe, platforms } from "../cut/platforms.js";
import { endFrame, trackOf } from "../model/facts.js";
import { change, showToast, studio } from "../store.js";
import { timeText } from "../text.js";

function frameStatus(platform) {
  if (!needsReframe(platform)) return "Every clip fits.";
  const clips =
    trackOf({ timeline: studio.timeline, trackId: "video" })?.clips ?? [];
  const centered = clips.filter(
    (clip) => clip.reframe[platform.id] === undefined,
  ).length;
  return centered === 0
    ? `Every clip is framed for ${platform.ratio}.`
    : `${centered} of ${clips.length} clips use the center of the 16:9 picture.`;
}

export function exportMarkup() {
  const rows = platforms
    .map((platform) => {
      if (!studio.platformIds.includes(platform.id)) {
        return `<li class="export-row" data-picked="false">
          <div><strong>${platform.name}</strong> <span class="fact">${platform.ratio}, not picked</span></div>
          <div class="row-end"><button type="button" data-action="toggle-platform" data-platform="${platform.id}">Add</button></div>
        </li>`;
      }
      const status = frameStatus(platform);
      const fix = status.includes("center")
        ? `<button type="button" data-action="check-framing" data-platform="${platform.id}">Check the framing</button>`
        : "";
      return `<li class="export-row">
        <div><strong>${platform.name}</strong> <span class="fact">${platform.ratio}, ${timeText(endFrame(studio.timeline))}</span><p class="fact">${status}</p></div>
        <div class="row-end">${fix}<button type="button" class="primary" data-action="export-platform" data-platform="${platform.id}">Export</button></div>
      </li>`;
    })
    .join("");
  return `<h2>Export</h2>
    <p class="fact">Each picked platform gets its own file in its own shape. Add a platform here at any time. Captions are burned in, and a caption file goes next to each video.</p>
    <ul class="export-list">${rows}</ul>`;
}

onClick({
  "check-framing": ({ data }) =>
    change({ sheet: undefined, view: "cut", platformId: data.platform }),
  "export-platform": ({ data }) => {
    const platform = platforms.find((each) => each.id === data.platform);
    change({ sheet: undefined });
    showToast(
      `Exported exports/the-ninth-bell-${platform?.id ?? "video"}.mp4 and its caption file.`,
    );
  },
});
