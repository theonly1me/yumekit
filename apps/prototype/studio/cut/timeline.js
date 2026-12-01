import { assetArt } from "../art.js";
import { changedClipIds, isApplied } from "../changes/review.js";
import { assetById, endFrame, shotOfClip } from "../model/facts.js";
import { framesPerSecond, shownTimeline, studio } from "../store.js";
import { escapeText, timeText } from "../text.js";
import { needsReframe, platformOf } from "./platforms.js";

export function pixelsOf(frames) {
  return (frames / framesPerSecond) * studio.pixelsPerSecond;
}

function badgesOf(options) {
  const { clip, asset, shot } = options;
  const badges = [];
  if (shot?.locked) badges.push("Locked");
  if (asset?.kind === "picture") badges.push("Picture");
  if (asset?.stage === "draft") badges.push("Draft");
  if (clip.sound) badges.push("Sound on");
  if (clip.speed !== undefined && clip.speed !== 1)
    badges.push(`${clip.speed}x`);
  const isReframed = needsReframe(platformOf(studio.platformId));
  if (
    isReframed &&
    clip.reframe !== undefined &&
    clip.reframe[studio.platformId] === undefined
  )
    badges.push("Centered");
  return badges
    .map((badge) => `<span class="clip-badge">${badge}</span>`)
    .join("");
}

function contentOf(options) {
  const { track, clip } = options;
  if (track.kind === "captions") {
    return `<span class="clip-text">${escapeText(clip.text)}</span>`;
  }
  const asset = assetById({ assets: studio.assets, assetId: clip.assetId });
  if (track.kind !== "video") {
    const volume =
      clip.volume === 0
        ? ""
        : `<span class="clip-badge">${clip.volume > 0 ? "+" : ""}${clip.volume} dB</span>`;
    return `<span class="wave" aria-hidden="true"></span><span class="clip-name">${escapeText(asset?.name ?? "")}</span>${volume}`;
  }
  const shot = shotOfClip({ clip, assets: studio.assets, shots: studio.shots });
  return `<span class="clip-thumb">${assetArt(asset)}</span><span class="clip-name">${shot === undefined ? "" : `${shot.number} ${escapeText(shot.title)}`}</span><span class="clip-badges">${badgesOf({ clip, asset, shot })}</span>`;
}

function clipMarkup(options) {
  const { track, clip, changed } = options;
  const selected = studio.selection.clipIds.includes(clip.id);
  const fades =
    track.kind === "captions"
      ? ""
      : `<span class="fade-in" style="width:${pixelsOf(clip.fadeIn)}px"></span><span class="fade-out" style="width:${pixelsOf(clip.fadeOut)}px"></span>`;
  return `<div class="clip" data-clip="${clip.id}" data-kind="${track.kind}" data-selected="${selected}" data-changed="${changed}" style="left:${pixelsOf(clip.start)}px;width:${pixelsOf(clip.duration)}px">
    <span class="edge" data-edge="start" aria-hidden="true"></span>
    ${fades}${contentOf({ track, clip })}
    <span class="edge" data-edge="end" aria-hidden="true"></span>
  </div>`;
}

function ghostsOf(track) {
  if (studio.review === undefined || studio.changesVariant !== "suggestions")
    return "";
  return studio.review.changes
    .filter((item) => item.state === "open")
    .flatMap((item) =>
      item.after.filter((placed) => placed.trackId === track.id),
    )
    .map(
      ({ clip }) =>
        `<div class="ghost" style="left:${pixelsOf(clip.start)}px;width:${pixelsOf(clip.duration)}px" aria-hidden="true"></div>`,
    )
    .join("");
}

function laneMarkup(options) {
  const { track, changed } = options;
  const clips = track.clips
    .map((clip) =>
      clipMarkup({
        track,
        clip,
        changed: changed.has(clip.id) && isApplied(changed.get(clip.id)),
      }),
    )
    .join("");
  return `<div class="lane" data-track="${track.id}" data-kind="${track.kind}">${clips}${ghostsOf(track)}</div>`;
}

function rulerMarkup(seconds) {
  const step = studio.pixelsPerSecond < 14 ? 10 : 5;
  const ticks = [...Array(Math.ceil(seconds / step) + 1).keys()]
    .map(
      (index) =>
        `<span class="tick" style="left:${index * step * studio.pixelsPerSecond}px">${timeText(index * step * framesPerSecond).replace(".0", "")}</span>`,
    )
    .join("");
  return `<div class="ruler" data-ruler="true">${ticks}</div>`;
}

function rangeMarkup() {
  const range = studio.range;
  if (range === undefined) return "";
  return `<div class="range" style="left:${pixelsOf(range.start)}px;width:${pixelsOf(range.end - range.start)}px" aria-hidden="true"></div>`;
}

export function timelineWidthSeconds() {
  return Math.max(60, endFrame(shownTimeline()) / framesPerSecond + 12);
}

export function tracksMarkup() {
  const seconds = timelineWidthSeconds();
  const changed = changedClipIds();
  const timeline = shownTimeline();
  const heads = timeline.tracks
    .map(
      (track) =>
        `<div class="track-head" data-kind="${track.kind}">${track.name}</div>`,
    )
    .join("");
  const lanes = timeline.tracks
    .map((track) => laneMarkup({ track, changed }))
    .join("");
  return `<div class="timeline-body">
    <div class="track-heads"><div class="ruler-head"></div>${heads}</div>
    <div class="lanes-scroll" data-lanes-scroll="true">
      <div class="lanes" style="width:${seconds * studio.pixelsPerSecond}px">
        ${rulerMarkup(seconds)}${lanes}${rangeMarkup()}
        <div class="playhead" style="left:${pixelsOf(studio.playhead)}px" aria-hidden="true"></div>
      </div>
    </div>
  </div>`;
}
