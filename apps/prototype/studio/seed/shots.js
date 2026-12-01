import { versionName } from "./versionNames.js";

export const presetChoices = {
  camera: ["Slow push in", "Static", "Pan left", "Handheld", "Crane up"],
  lens: ["24 mm", "35 mm", "50 mm", "85 mm"],
  light: ["Dawn", "Overcast", "Lantern", "Blue hour"],
  color: ["Warm film", "Cold steel", "Faded print"],
};

const shotRows = [
  "harbor|Harbor at dawn|6|Three days before the fog, the harbor still slept.|Slow push in|35 mm|Dawn|Warm film",
  "tower|Odo at the tower|5|Odo had rung the bells for forty years.|Static|50 mm|Overcast|Warm film",
  "bell|The cracked bell|5|Eight bells. One of them broken.|Crane up|85 mm|Lantern|Faded print",
  "deck|Wren casts off|6|So Wren took the last ferry out.|Handheld|35 mm|Dawn|Warm film",
  "fog|The fog wall|7|Into a wall with no door.|Slow push in|24 mm|Overcast|Cold steel",
  "drift|Pell's drifting boat|6|Someone was out there.|Pan left|50 mm|Blue hour|Cold steel",
  "stair|The iced stair|6|Two hundred steps of ice.|Crane up|24 mm|Blue hour|Cold steel",
  "loft|The ninth bell|7|And she rang the ninth bell.|Slow push in|35 mm|Lantern|Warm film",
];

export function firstShots() {
  return [...shotRows.entries()].map(([index, row]) => {
    const [art, title, seconds, line, camera, lens, light, color] =
      row.split("|");
    return {
      id: `s${index + 1}`,
      number: index + 1,
      art,
      title,
      seconds: Number(seconds),
      line,
      presets: { camera, lens, light, color },
      usedPictureId: undefined,
      usedClipId: undefined,
      pictureApproved: false,
      locked: false,
      making: undefined,
    };
  });
}

const prices = { picture: 0.04, draft: 0.08, final: 0.4 };

export function priceOf(stage) {
  return prices[stage];
}

export function shotAsset(options) {
  const { id, shot, kind, stage, number, round } = options;
  const isClip = kind === "clip";
  const variant = (number - 1) % 3;
  return {
    id,
    kind,
    stage,
    number,
    round,
    name: versionName({ shot, kind, variant }),
    shotId: shot.id,
    art: shot.art,
    variant,
    mirror: number % 2 === 0,
    seconds: isClip ? shot.seconds + 1 : undefined,
    quality: !isClip ? "Picture" : stage === "final" ? "1080p" : "480p",
    shape: "16:9",
    cost: isClip ? priceOf(stage) : priceOf("picture"),
    discarded: false,
    kept: false,
    verdict: undefined,
    tags: [],
    marks: [],
    comment: "",
  };
}

export function audioAssets(shots) {
  const voices = shots.map((shot) => ({
    id: `voice-${shot.id}`,
    kind: "voice",
    name: `Line ${shot.number}: ${shot.line}`,
    shotId: shot.id,
    seconds: Math.max(2.5, shot.seconds - 1.5),
    round: 1,
    discarded: false,
    kept: false,
  }));
  const others = [
    ["music-strings", "music", "Low strings and a slow drum", 52],
    ["music-swell", "music", "Drum swell", 12],
    ["sound-gulls", "sound", "Harbor gulls", 8],
    ["sound-bell", "sound", "Bell strike", 3],
  ].map(([id, kind, name, seconds]) => ({
    id,
    kind,
    name,
    seconds,
    round: 1,
    discarded: false,
    kept: false,
  }));
  return [...voices, ...others];
}

export function assetLabel(asset) {
  if (asset.kind === "picture") return `Picture ${asset.number}`;
  if (asset.kind === "clip") {
    return asset.stage === "final"
      ? `Final ${asset.number}, ${asset.quality}`
      : `Draft ${asset.number}, ${asset.quality}`;
  }
  return asset.name;
}
