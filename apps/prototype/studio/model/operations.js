import { framesOf, mediaClip } from "./clips.js";
import { endOf, findClip, overlapsOther, sortClips, trackOf } from "./facts.js";

const shortestClip = 6;

function splitWords(options) {
  const { text, share } = options;
  const words = text.split(" ");
  const cut = Math.min(
    words.length - 1,
    Math.max(1, Math.round(words.length * share)),
  );
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export function splitClip(options) {
  const { timeline, clipId, frame, idOf } = options;
  const placed = findClip({ timeline, clipId });
  if (placed === undefined) return undefined;
  const { track, clip } = placed;
  if (frame - clip.start < 2 || endOf(clip) - frame < 2) return undefined;
  const second = structuredClone(clip);
  second.id = idOf("c");
  second.start = frame;
  second.duration = endOf(clip) - frame;
  second.from = clip.from + (frame - clip.start);
  clip.duration = frame - clip.start;
  if (clip.text !== undefined) {
    const share = clip.duration / (clip.duration + second.duration);
    [clip.text, second.text] = splitWords({ text: clip.text, share });
  }
  track.clips.push(second);
  sortClips(track);
  return second.id;
}

export function closeGap(options) {
  const { tracks, from, length } = options;
  const end = from + length;
  tracks.forEach((track) => {
    track.clips = track.clips.filter(
      (clip) => clip.start < from || endOf(clip) > end,
    );
    track.clips.forEach((clip) => {
      if (clip.start >= end) {
        clip.start -= length;
      } else if (clip.start < from && endOf(clip) > from) {
        clip.duration -= Math.min(length, endOf(clip) - from);
      }
    });
  });
}

export function removeClips(options) {
  const { timeline, clipIds, ripple } = options;
  clipIds.forEach((clipId) => {
    const placed = findClip({ timeline, clipId });
    if (placed === undefined) return;
    const { track, clip } = placed;
    track.clips = track.clips.filter((other) => other.id !== clipId);
    if (!ripple) return;
    const tracks = track.kind === "video" ? timeline.tracks : [track];
    closeGap({ tracks, from: clip.start, length: clip.duration });
  });
}

export function moveClip(options) {
  const { timeline, clipId, start, trackId } = options;
  const placed = findClip({ timeline, clipId });
  if (placed === undefined) return { kind: "missing" };
  const target = trackOf({ timeline, trackId }) ?? placed.track;
  const begin = Math.max(0, start);
  const isClear = !overlapsOther({
    track: target,
    clipId,
    start: begin,
    duration: placed.clip.duration,
  });
  if (!isClear) return { kind: "overlap" };
  placed.track.clips = placed.track.clips.filter(
    (clip) => clip !== placed.clip,
  );
  placed.clip.start = begin;
  target.clips.push(placed.clip);
  sortClips(target);
  return { kind: "done" };
}

export function trimClip(options) {
  const { timeline, clipId, edge, delta, longest } = options;
  const placed = findClip({ timeline, clipId });
  if (placed === undefined) return { kind: "missing" };
  const { track, clip } = placed;
  const limit = longest ?? Number.POSITIVE_INFINITY;
  const next = { start: clip.start, duration: clip.duration, from: clip.from };
  if (edge === "start") {
    const move = Math.max(
      -clip.from,
      Math.min(delta, clip.duration - shortestClip),
    );
    next.start = Math.max(0, clip.start + move);
    next.from = clip.from + (next.start - clip.start);
    next.duration = clip.duration - (next.start - clip.start);
  } else {
    next.duration = Math.min(
      limit - clip.from,
      Math.max(shortestClip, clip.duration + delta),
    );
  }
  if (overlapsOther({ track, clipId, ...next })) return { kind: "overlap" };
  Object.assign(clip, next);
  return { kind: "done" };
}

export function placeAsset(options) {
  const { timeline, trackId, asset, start, idOf } = options;
  const track = trackOf({ timeline, trackId });
  if (track === undefined) return undefined;
  const duration = framesOf(asset.seconds ?? 4);
  let begin = Math.max(0, start);
  const blocking = () =>
    track.clips.find(
      (other) => begin < endOf(other) && other.start < begin + duration,
    );
  for (let found = blocking(); found !== undefined; found = blocking()) {
    begin = endOf(found);
  }
  const clip = mediaClip({
    id: idOf("c"),
    assetId: asset.id,
    start: begin,
    duration,
  });
  track.clips.push(clip);
  sortClips(track);
  return clip.id;
}

export function putClips(options) {
  const { timeline, placed, removeIds } = options;
  removeIds.forEach((clipId) =>
    removeClips({ timeline, clipIds: [clipId], ripple: false }),
  );
  placed.forEach(({ trackId, clip }) => {
    removeClips({ timeline, clipIds: [clip.id], ripple: false });
    const track = trackOf({ timeline, trackId });
    track?.clips.push(structuredClone(clip));
    if (track !== undefined) sortClips(track);
  });
}
