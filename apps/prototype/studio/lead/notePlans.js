import { framesOf } from "../model/clips.js";
import { closeGap } from "../model/operations.js";
import {
  clipAt,
  endOf,
  placedClips,
  shotOfClip,
  trackOf,
} from "../model/facts.js";
import { priceOf, shotAsset } from "../seed/shots.js";
import { nextId, studio } from "../store.js";

const rules = [
  { kind: "music", pattern: /music|loud|quiet|volume|drum/i },
  { kind: "caption", pattern: /caption|word|spell|typo|text|say/i },
  { kind: "trim", pattern: /long|slow|drag|short|tight|trim|cut|fast/i },
];

function frameOf(target) {
  return target.frame ?? target.start ?? 0;
}

function clipOnTrack(options) {
  const { timeline, trackId, frame } = options;
  const track = trackOf({ timeline, trackId });
  return track === undefined ? undefined : clipAt({ track, frame });
}

export function kindOf(note) {
  if (note.target.kind === "shot") return "remake";
  if (note.target.kind === "pin") return "reframe";
  return rules.find((rule) => rule.pattern.test(note.text))?.kind ?? "remake";
}

export function shotOfNote(options) {
  const { note, timeline } = options;
  if (note.target.kind === "shot") {
    return studio.shots.find((shot) => shot.id === note.target.shotId);
  }
  const clip = clipOnTrack({
    timeline,
    trackId: "video",
    frame: frameOf(note.target),
  });
  return clip === undefined
    ? undefined
    : shotOfClip({ clip, assets: studio.assets, shots: studio.shots });
}

export function changesShot(kind) {
  return kind === "remake" || kind === "reframe" || kind === "trim";
}

export function priceOfNote(kind) {
  return kind === "remake" ? priceOf("final") : 0;
}

function quotedWords(text) {
  return /"([^"]+)"|“([^”]+)”/.exec(text)?.slice(1).find(Boolean);
}

function shorter(text) {
  const words = text.replace(/[.,]$/, "").split(" ");
  return words.length > 5
    ? `${words.slice(0, 5).join(" ")}.`
    : `${words.join(" ")}!`;
}

const apply = {
  music: ({ timeline, frame, note }) => {
    const clip = clipOnTrack({ timeline, trackId: "music", frame });
    if (clip === undefined) return undefined;
    const louder = /louder|too quiet|cannot hear|can't hear|turn it up/i.test(
      note.text,
    );
    clip.volume += louder ? 4 : -4;
    return { summary: `Music 4 dB quieter (now ${clip.volume} dB)` };
  },
  caption: ({ timeline, frame, note }) => {
    const clip = clipOnTrack({ timeline, trackId: "captions", frame });
    if (clip === undefined) return undefined;
    const before = clip.text;
    clip.text = quotedWords(note.text) ?? shorter(before);
    return { summary: `Caption now says “${clip.text}”` };
  },
  trim: ({ timeline, frame, note, shot }) => {
    const clip = clipOnTrack({ timeline, trackId: "video", frame });
    if (clip === undefined) return undefined;
    const step = framesOf(0.75);
    const oldEnd = endOf(clip);
    if (/slower|longer|more time|linger|hold/i.test(note.text)) {
      timeline.tracks.forEach((track) =>
        track.clips
          .filter((other) => other.start >= oldEnd)
          .forEach((other) => {
            other.start += step;
          }),
      );
      clip.duration += step;
      return {
        summary: `Shot ${shot?.number ?? ""} 0.8 s longer, the rest moves back`,
      };
    }
    clip.duration -= step;
    closeGap({ tracks: timeline.tracks, from: oldEnd - step, length: step });
    return {
      summary: `Shot ${shot?.number ?? ""} 0.8 s shorter, the rest moves up`,
    };
  },
  reframe: ({ timeline, frame, note, shot }) => {
    const clip = clipOnTrack({ timeline, trackId: "video", frame });
    if (clip === undefined) return undefined;
    clip.crop = { zoom: 1.3, x: note.target.x, y: note.target.y };
    return {
      summary: `Shot ${shot?.number ?? ""} reframed closer to your pin`,
    };
  },
  remake: ({ timeline, shot }) => {
    if (shot === undefined) return undefined;
    const finals = studio.assets.filter(
      (asset) => asset.shotId === shot.id && asset.stage === "final",
    );
    const asset = shotAsset({
      id: nextId("a"),
      shot,
      kind: "clip",
      stage: "final",
      number: finals.length + 1,
      round: 4,
    });
    studio.assets.push(asset);
    shot.usedClipId = asset.id;
    const clip = trackOf({ timeline, trackId: "video" })?.clips.find(
      (each) =>
        shotOfClip({ clip: each, assets: studio.assets, shots: studio.shots })
          ?.id === shot.id,
    );
    if (clip !== undefined) clip.assetId = asset.id;
    return {
      summary: `New final of shot ${shot.number} (final ${asset.number})`,
    };
  },
};

function placedById(timeline) {
  return new Map(
    placedClips(timeline).map((placed) => [placed.clip.id, placed]),
  );
}

function changedClips(options) {
  const before = placedById(options.before);
  const after = [...placedById(options.after).values()].filter(
    (placed) =>
      JSON.stringify(placed.clip) !==
      JSON.stringify(before.get(placed.clip.id)?.clip),
  );
  const copy = (placed) => ({
    trackId: placed.track.id,
    clip: structuredClone(placed.clip),
  });
  return {
    before: after
      .map((placed) => before.get(placed.clip.id))
      .filter((placed) => placed !== undefined)
      .map(copy),
    after: after.map(copy),
  };
}

export function planChange(options) {
  const { note, timeline, kind } = options;
  const shot = shotOfNote({ note, timeline });
  const before = structuredClone(timeline);
  const done = apply[kind]({
    timeline,
    frame: frameOf(note.target),
    note,
    shot,
  });
  if (done === undefined) return undefined;
  const clips = changedClips({ before, after: timeline });
  return {
    id: nextId("change"),
    noteId: note.id,
    kind,
    summary: done.summary,
    ...clips,
    state: "open",
    frame: frameOf(note.target),
  };
}
