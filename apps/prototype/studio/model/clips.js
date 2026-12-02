import { framesPerSecond } from "../frames.js";

export function framesOf(seconds) {
  return Math.round(seconds * framesPerSecond);
}

export function emptyTimeline() {
  return {
    tracks: [
      { id: "video", kind: "video", name: "Video", clips: [] },
      { id: "overlay", kind: "video", name: "Overlay", clips: [] },
      { id: "captions", kind: "captions", name: "Captions", clips: [] },
      { id: "voice", kind: "voice", name: "Voice", clips: [] },
      { id: "music", kind: "music", name: "Music", clips: [] },
      { id: "sound", kind: "sound", name: "Sound", clips: [] },
    ],
  };
}

export function mediaClip(options) {
  const { id, assetId, start, duration } = options;
  return {
    id,
    assetId,
    start,
    duration,
    from: 0,
    volume: 0,
    fadeIn: 0,
    fadeOut: 0,
    sound: false,
    speed: 1,
    crop: { zoom: 1, x: 0.5, y: 0.5 },
    reframe: {},
  };
}

export function captionClip(options) {
  const { id, text, start, duration } = options;
  return { id, text, start, duration, from: 0 };
}
