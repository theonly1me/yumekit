import { onInput } from "../actions.js";
import { recordVersion } from "../edits.js";
import { findClip } from "../model/facts.js";
import { notify, studio } from "../store.js";
import { refreshFrame } from "./play.js";

const pending = { before: undefined };

function liveEdit(options) {
  const { event, label, apply } = options;
  const [clipId] = studio.selection.clipIds;
  const placed =
    clipId === undefined
      ? undefined
      : findClip({ timeline: studio.timeline, clipId });
  if (placed === undefined) return;
  pending.before ??= structuredClone(studio.timeline);
  apply(placed.clip);
  if (event.type === "input") {
    refreshFrame();
    return;
  }
  studio.undo.push({ label, timeline: pending.before });
  studio.redo = [];
  pending.before = undefined;
  recordVersion({ by: "you", summary: label });
  notify();
}

const fieldLabels = {
  "crop.zoom": "Cropped a clip",
  "crop.x": "Cropped a clip",
  "crop.y": "Cropped a clip",
  reframe: "Reframed a clip",
  volume: "Changed the volume",
  fadeIn: "Changed a fade",
  fadeOut: "Changed a fade",
};

function setField(options) {
  const { clip, field, value } = options;
  if (field === "reframe") {
    clip.reframe[studio.platformId] = { x: value };
    return;
  }
  if (field.startsWith("crop.")) {
    clip.crop[field.slice(5)] = value;
    return;
  }
  clip[field] = value;
}

onInput({
  "clip-field": ({ target, data, event }) => {
    if (!(target instanceof HTMLInputElement)) return;
    const value = Number(target.value);
    const output = target.closest("label")?.querySelector("output");
    if (output !== null && output !== undefined && event.type === "input")
      output.textContent = String(value);
    liveEdit({
      event,
      label: fieldLabels[data.field] ?? "Changed a clip",
      apply: (clip) => setField({ clip, field: data.field, value }),
    });
  },
  "clip-sound": ({ target, event }) => {
    if (!(target instanceof HTMLInputElement)) return;
    liveEdit({
      event,
      label: target.checked ? "Turned clip sound on" : "Turned clip sound off",
      apply: (clip) => {
        clip.sound = target.checked;
      },
    });
  },
  "clip-speed": ({ target, event }) => {
    if (!(target instanceof HTMLSelectElement)) return;
    liveEdit({
      event,
      label: `Speed ${target.value}x`,
      apply: (clip) => {
        clip.speed = Number(target.value);
      },
    });
  },
  "clip-version": ({ target, event }) => {
    if (!(target instanceof HTMLSelectElement)) return;
    liveEdit({
      event,
      label: "Changed the version of a clip",
      apply: (clip) => {
        clip.assetId = target.value;
      },
    });
  },
  "caption-text": ({ target, event }) => {
    if (!(target instanceof HTMLTextAreaElement)) return;
    liveEdit({
      event,
      label: "Changed a caption",
      apply: (clip) => {
        clip.text = target.value;
      },
    });
  },
});
