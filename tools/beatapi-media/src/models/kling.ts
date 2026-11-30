import { perSecond, type VideoModel, wideAndTall } from "./types.ts";

const kling4 = {
  defaultResolution: "720p",
  aspectRatios: [...wideAndTall, "1:1", "21:9"],
  maximumReferences: 10,
} as const;

export const klingModels: readonly VideoModel[] = [
  {
    id: "kling-v3",
    label: "Kling 3.0",
    duration: { minimum: 3, maximum: 15, default: 5 },
    defaultResolution: "pro",
    aspectRatios: [...wideAndTall, "1:1"],
    audioField: "sound",
    pricing: perSecond({ std: 0.88, pro: 1.04 }),
  },
  {
    ...kling4,
    id: "kling-v4",
    label: "Kling 4.0",
    duration: { minimum: 3, maximum: 30, default: 5 },
    pricing: perSecond({ "720p": 1.2, "1080p": 1.84 }),
  },
  {
    ...kling4,
    id: "kling-v4-flash",
    label: "Kling 4.0 Flash",
    duration: { minimum: 3, maximum: 20, default: 5 },
    firstFrameOnly: true,
    pricing: perSecond({ "720p": 0.6392 }),
  },
];
