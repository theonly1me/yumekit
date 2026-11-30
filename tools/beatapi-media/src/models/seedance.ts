import { cinemaShapes, perSecond, type VideoModel } from "./types.ts";

const seedance2 = {
  duration: { minimum: 4, maximum: 15, default: 5 },
  defaultResolution: "720p",
  aspectRatios: cinemaShapes,
  maximumReferences: 9,
} as const;

const seedance25 = {
  ...seedance2,
  duration: { minimum: 4, maximum: 30, default: 5 },
  audioField: "generate_audio",
} as const;

export const seedanceModels: readonly VideoModel[] = [
  {
    ...seedance25,
    id: "seedance-2.5",
    label: "Seedance 2.5",
    maximumReferences: 30,
    pricing: perSecond({
      "480p": 0.774512,
      "720p": 1.5633,
      "1080p": 3.869168,
      "4K": 6.612759,
    }),
  },
  {
    ...seedance25,
    id: "seedance-2.5-flash",
    label: "Seedance 2.5 Flash",
    maximumReferences: 10,
    pricing: perSecond({ "480p": 0.4777, "720p": 1.027311 }),
  },
  {
    ...seedance2,
    id: "seedance-2",
    label: "Seedance 2.0",
    audioField: "generate_audio",
    referenceLimitAtResolution: { resolution: "1080p", maximum: 0 },
    pricing: perSecond({
      "480p": 0.508965,
      "720p": 1.027311,
      "1080p": 2.562695,
      "4K": 5.225889,
    }),
  },
  {
    ...seedance2,
    id: "seedance-2-fast",
    label: "Seedance 2.0 Fast",
    audioField: "generate_audio",
    pricing: perSecond({ "480p": 0.409385, "720p": 0.826316 }),
  },
  {
    ...seedance2,
    id: "seedance-2-mini",
    label: "Seedance 2.0 Mini",
    pricing: perSecond({ "480p": 0.135995, "720p": 0.28799 }),
  },
];
