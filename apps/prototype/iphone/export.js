import { film, session } from "./projects.js";
import { escapeText } from "../state.js";

function sampleVideo() {
  return session.project === film
    ? "unwritten-sample.mp4"
    : "storyboard-sample.mp4";
}

export function exportView() {
  if (session.project.stage !== "Finished")
    return '<h2>Export</h2><section class="card"><h3>No finished cut yet</h3><p>Your MP4 will appear here after the cut is ready.</p><button data-action="project">View project</button></section>';
  return `<span class="kicker">Export</span><h2>${escapeText(session.project.title)}</h2>
  <video class="film-player" controls playsinline preload="metadata" src="${sampleVideo()}" aria-label="Sample film"></video>
  <h3>Sample cut</h3><p class="meta">MP4 · 3 seconds · 640 × 360</p>
  <p data-export-status role="status"></p>`;
}

export function exportButtons() {
  if (session.project.stage !== "Finished") return "";
  return `<a class="save-film" href="${sampleVideo()}" download>Download MP4</a>
    <button type="button" data-share-film hidden>Share or save to Photos</button>`;
}

export async function prepareShare(phone) {
  const button = phone.querySelector("[data-share-film]");
  if (!button || !navigator.canShare || !navigator.share) return;
  const status = phone.querySelector("[data-export-status]");
  const filename = sampleVideo();
  try {
    const response = await fetch(filename);
    if (!response.ok) return;
    const blob = await response.blob();
    if (blob.type !== "video/mp4") return;
    const file = new File([blob], filename, { type: blob.type });
    const data = { files: [file] };
    if (!navigator.canShare(data)) return;
    button.hidden = false;
    status.textContent =
      "On iPhone, choose Save Video in the share sheet to keep a copy in Photos.";
    button.addEventListener("click", async () => {
      try {
        await navigator.share(data);
      } catch (error) {
        if (error.name !== "AbortError")
          status.textContent =
            "Sharing is unavailable. Use Download MP4 to save the film.";
      }
    });
  } catch {
    status.textContent = "Use Download MP4 to save the film.";
  }
}
