import { cinemaShapes, perSecond, type VideoModel } from "./types.ts";

const h3 = {
  duration: { minimum: 4, maximum: 30, default: 5 },
  defaultResolution: "768p",
  aspectRatios: cinemaShapes,
  maximumReferences: 9,
  durationLimitAtResolution: { resolution: "2K", maximum: 15 },
} as const;

const h3Max = {
  duration: { minimum: 5, maximum: 15, default: 5 },
  defaultResolution: "768p",
  aspectRatios: [],
} as const;

export const minimaxModels: readonly VideoModel[] = [
  {
    ...h3,
    id: "minimax-h3",
    label: "MiniMax H3",
    pricing: {
      ...perSecond({ "480p": 0.16, "768p": 0.24, "1080p": 0.376, "2K": 0.4 }),
      doubleAfter: 15,
    },
  },
  {
    ...h3,
    id: "minimax-h3-fast",
    label: "MiniMax H3 Fast",
    pricing: {
      ...perSecond({ "480p": 0.32, "768p": 0.48, "1080p": 0.752, "2K": 0.8 }),
      doubleAfter: 15,
    },
  },
  {
    ...h3Max,
    id: "minimax-h3-normal",
    label: "MiniMax H3 Normal",
    aspectRatios: cinemaShapes,
    aspectRatioWithFrames: true,
    maximumReferences: 4,
    pricing: perSecond({ "480p": 0.14, "768p": 0.16, "1080p": 0.2 }),
  },
  {
    ...h3Max,
    id: "minimax-h3-max",
    label: "MiniMax H3 Max",
    pricing: perSecond({ "480p": 0.4, "768p": 0.64, "1080p": 1.28 }),
  },
  {
    ...h3Max,
    id: "minimax-h3-max-turbo",
    label: "MiniMax H3 Max Turbo",
    pricing: perSecond({ "480p": 0.2, "768p": 0.32, "1080p": 0.64 }),
  },
];
