import { assetArt } from "../art.js";
import {
  assetById,
  clipAt,
  endOf,
  shotOfClip,
  trackOf,
} from "../model/facts.js";
import { studio } from "../store.js";
import { escapeText } from "../text.js";
import { artWidthShare, needsReframe, platformOf } from "./platforms.js";

function framingOf(options) {
  const { clip, shot, isReframed } = options;
  const progress = (studio.playhead - clip.start) / Math.max(1, clip.duration);
  const camera = shot?.presets.camera;
  const push = camera === "Slow push in" ? 1 + 0.06 * progress : 1;
  const pan = camera === "Pan left" ? -3 * progress : 0;
  const focus = isReframed ? (clip.reframe[studio.platformId]?.x ?? 0.5) : 0.5;
  const { zoom, x, y } = clip.crop;
  return `--focus:${focus};--zoom:${zoom * push};--origin-x:${x * 100}%;--origin-y:${y * 100}%;--pan:${pan}%`;
}

function layerMarkup(options) {
  const { timeline, trackId, isReframed } = options;
  const track = trackOf({ timeline, trackId });
  const clip =
    track === undefined ? undefined : clipAt({ track, frame: studio.playhead });
  if (clip === undefined) return { markup: "", clip };
  const asset = assetById({ assets: studio.assets, assetId: clip.assetId });
  const shot = shotOfClip({ clip, assets: studio.assets, shots: studio.shots });
  const fade = Math.min(
    clip.fadeIn === 0 ? 1 : (studio.playhead - clip.start) / clip.fadeIn,
    clip.fadeOut === 0 ? 1 : (endOf(clip) - studio.playhead) / clip.fadeOut,
  );
  return {
    clip,
    shot,
    asset,
    markup: `<div class="layer" style="${framingOf({ clip, shot, isReframed })};opacity:${Math.max(0, Math.min(1, fade))}"><div class="layer-art">${assetArt(asset)}</div></div>`,
  };
}

function captionMarkup(timeline) {
  const track = trackOf({ timeline, trackId: "captions" });
  const clip =
    track === undefined ? undefined : clipAt({ track, frame: studio.playhead });
  if (clip === undefined) return "";
  return `<p class="caption" data-style="${studio.captionStyle}"><span>${escapeText(clip.text)}</span></p>`;
}

function pinsMarkup() {
  return studio.notes
    .filter((note) => note.target.kind === "pin" && note.state !== "answered")
    .filter((note) => Math.abs(note.target.frame - studio.playhead) < 24)
    .map(
      (note) =>
        `<span class="pin" style="left:${note.target.x * 100}%;top:${note.target.y * 100}%">${note.number}</span>`,
    )
    .join("");
}

function badgeMarkup(options) {
  const { video, isReframed } = options;
  if (video.clip === undefined) return "";
  const shotTag =
    video.shot === undefined
      ? ""
      : `<span class="frame-tag">Shot ${video.shot.number}${video.asset?.stage === "draft" ? ", draft" : video.asset?.kind === "picture" ? ", picture only" : ""}</span>`;
  const needsReframe =
    isReframed && video.clip.reframe[studio.platformId] === undefined;
  const reframe = needsReframe
    ? `<button type="button" class="frame-badge" data-action="reframe-clip" data-clip="${video.clip.id}">Made 16:9, centered for ${platformOf(studio.platformId).ratio}. Reframe</button>`
    : "";
  return `<div class="frame-badges">${shotTag}${reframe}</div>`;
}

function frameMarkup(options) {
  const { timeline, label, withPins } = options;
  const platform = platformOf(studio.platformId);
  const isReframed = needsReframe(platform);
  const shape = platform.height > platform.width ? "tall" : "wide";
  const frameStyle = `aspect-ratio:${platform.width} / ${platform.height};--art-width:${artWidthShare(platform) * 100}%`;
  const video = layerMarkup({ timeline, trackId: "video", isReframed });
  const overlay = layerMarkup({ timeline, trackId: "overlay", isReframed });
  const empty =
    video.clip === undefined && overlay.clip === undefined
      ? `<p class="frame-empty">Nothing at this time</p>`
      : "";
  return `<figure class="frame" data-shape="${shape}" style="${frameStyle}" ${withPins ? 'data-pin-target="true"' : ""}>
    ${video.markup}${overlay.markup}${empty}
    ${captionMarkup(timeline)}
    ${withPins ? pinsMarkup() : ""}
    ${withPins ? badgeMarkup({ video, isReframed }) : ""}
    ${label === undefined ? "" : `<figcaption>${label}</figcaption>`}
  </figure>`;
}

export function viewerMarkup() {
  const watching = studio.history.find((entry) => entry.id === studio.watching);
  if (watching !== undefined) {
    return `<div class="viewer" data-mode="watching">${frameMarkup({ timeline: watching.timeline, label: `Version ${watching.number}`, withPins: false })}</div>`;
  }
  const review = studio.review;
  if (review !== undefined && studio.changesVariant === "compare") {
    return `<div class="viewer" data-mode="compare">${frameMarkup({ timeline: review.before, label: "Before", withPins: false })}${frameMarkup({ timeline: studio.timeline, label: "After", withPins: false })}</div>`;
  }
  return `<div class="viewer">${frameMarkup({ timeline: studio.timeline, withPins: true })}</div>`;
}
