import { versionsOf } from "../shots/shotFacts.js";
import { assetTitle } from "../art.js";
import { assetById, findClip, shotOfClip } from "../model/facts.js";
import { framesPerSecond, studio } from "../store.js";
import { escapeText, secondsText } from "../text.js";
import { needsReframe, platformOf } from "./platforms.js";

export const captionStyles = ["Full line", "Word by word", "Large and bold"];

function slider(options) {
  const { label, field, min, max, step, value, shown = value } = options;
  return `<label class="slider"><span>${label}<output>${shown}</output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-input="clip-field" data-change="clip-field" data-field="${field}" /></label>`;
}

function fades(clip) {
  return `${slider({ label: "Fade in", field: "fadeIn", min: 0, max: 48, step: 6, value: clip.fadeIn, shown: secondsText(clip.fadeIn) })}
    ${slider({ label: "Fade out", field: "fadeOut", min: 0, max: 48, step: 6, value: clip.fadeOut, shown: secondsText(clip.fadeOut) })}`;
}

function buttons(list) {
  return `<div class="inspector-actions">${list.map(([action, text]) => `<button type="button" data-action="${action}">${text}</button>`).join("")}</div>`;
}

const editButtons = [
  ["split-here", "Split at playhead"],
  ["delete-clips", "Delete"],
  ["ripple-delete", "Delete and close gap"],
];

function videoMarkup(clip) {
  const asset = assetById({ assets: studio.assets, assetId: clip.assetId });
  const shot = shotOfClip({ clip, assets: studio.assets, shots: studio.shots });
  const platform = platformOf(studio.platformId);
  const versions =
    shot === undefined ? [] : versionsOf({ shot, assets: studio.assets });
  const options = versions
    .map(
      (version) =>
        `<option value="${version.id}" ${version.id === clip.assetId ? "selected" : ""}>${escapeText(assetTitle({ asset: version, shots: studio.shots }))}</option>`,
    )
    .join("");
  const reframe = needsReframe(platform)
    ? `<h4>Frame for ${platform.name} ${platform.ratio}</h4>${slider({ label: "Left or right", field: "reframe", min: 0, max: 1, step: 0.05, value: clip.reframe[studio.platformId]?.x ?? 0.5, shown: clip.reframe[studio.platformId] === undefined ? "Centered" : "Set" })}`
    : "";
  const sound = clip.sound
    ? slider({
        label: "Clip sound",
        field: "volume",
        min: -30,
        max: 6,
        step: 1,
        value: clip.volume,
        shown: `${clip.volume} dB`,
      })
    : "";
  return `<h3>${shot === undefined ? escapeText(asset?.name ?? "Clip") : `Shot ${shot.number}, ${escapeText(shot.title)}`}</h3>
    ${shot?.locked ? `<p class="fact">Locked. The lead asks you before it changes this shot. Your own edits are fine.</p>` : ""}
    <label class="select"><span>Version</span><select data-change="clip-version" ${shot?.locked ? "disabled" : ""}>${options}</select></label>
    ${reframe}
    <h4>Crop</h4>
    ${slider({ label: "Zoom", field: "crop.zoom", min: 1, max: 2, step: 0.05, value: clip.crop.zoom, shown: `${Math.round(clip.crop.zoom * 100)}%` })}
    ${slider({ label: "Across", field: "crop.x", min: 0, max: 1, step: 0.05, value: clip.crop.x, shown: `${Math.round(clip.crop.x * 100)}%` })}
    ${slider({ label: "Down", field: "crop.y", min: 0, max: 1, step: 0.05, value: clip.crop.y, shown: `${Math.round(clip.crop.y * 100)}%` })}
    <h4>Sound and timing</h4>
    <label class="check"><input type="checkbox" data-change="clip-sound" ${clip.sound ? "checked" : ""} /> Use the sound of this clip</label>
    ${sound}
    <label class="select"><span>Speed</span><select data-change="clip-speed">${[0.5, 1, 1.5, 2].map((speed) => `<option value="${speed}" ${speed === clip.speed ? "selected" : ""}>${speed}x</option>`).join("")}</select></label>
    ${fades(clip)}
    ${buttons(editButtons)}`;
}

function captionMarkup(clip) {
  const styles = captionStyles
    .map(
      (style) =>
        `<button type="button" class="segment" data-action="caption-style" data-style="${style}" aria-pressed="${style === studio.captionStyle}">${style}</button>`,
    )
    .join("");
  return `<h3>Caption</h3>
    <label class="select"><span>Words</span><textarea rows="3" data-input="caption-text" data-change="caption-text">${escapeText(clip.text)}</textarea></label>
    <h4>Style of every caption</h4>
    <div class="segments wrap">${styles}</div>
    ${buttons([...editButtons.slice(0, 1), ["join-caption", "Join with next"], ...editButtons.slice(1)])}`;
}

function audioMarkup(clip) {
  const asset = assetById({ assets: studio.assets, assetId: clip.assetId });
  return `<h3>${escapeText(asset?.name ?? "Sound")}</h3>
    <p class="fact">${secondsText(clip.duration)} used of ${asset?.seconds ?? 0} s</p>
    ${slider({ label: "Volume", field: "volume", min: -30, max: 6, step: 1, value: clip.volume, shown: `${clip.volume} dB` })}
    ${fades(clip)}
    ${buttons(editButtons)}`;
}

const keyList = [
  ["Space", "Play or pause"],
  ["← →", "One frame"],
  ["⇧ ← →", "One second"],
  ["S", "Split at the playhead"],
  ["⌫", "Delete"],
  ["⇧ ⌫", "Delete and close the gap"],
  ["M", "Note at the playhead"],
  ["⌘Z", "Undo"],
];

export function inspectorMarkup() {
  const ids = studio.selection.clipIds;
  if (ids.length > 1) {
    return `<h3>${ids.length} clips</h3>${buttons(editButtons.slice(1))}`;
  }
  const placed =
    ids.length === 1
      ? findClip({ timeline: studio.timeline, clipId: ids[0] })
      : undefined;
  if (placed === undefined) {
    const total = studio.timeline.tracks.reduce(
      (...[sum, track]) => sum + track.clips.length,
      0,
    );
    return `<h3>The cut</h3>
      <p class="fact">${total} clips on ${studio.timeline.tracks.length} tracks, ${framesPerSecond} frames a second. Select a clip to crop, reframe, trim, or change its sound.</p>
      <h4>Keys</h4>
      <dl class="keys">${keyList.map(([key, text]) => `<dt><kbd>${key}</kbd></dt><dd>${text}</dd>`).join("")}</dl>`;
  }
  if (placed.track.kind === "video") return videoMarkup(placed.clip);
  if (placed.track.kind === "captions") return captionMarkup(placed.clip);
  return audioMarkup(placed.clip);
}
