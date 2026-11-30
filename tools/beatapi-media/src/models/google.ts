import { perSecond, type VideoModel, wideAndTall } from "./types.ts";

const omni = {
  defaultResolution: "720p",
  aspectRatios: wideAndTall,
  aspectRatioWithFrames: true,
  maximumReferences: 10,
} as const;

export const googleModels: readonly VideoModel[] = [
  {
    ...omni,
    id: "gemini-omni-1.1-flash",
    label: "Gemini Omni 1.1 Flash",
    duration: { minimum: 3, maximum: 10, default: 5 },
    pricing: perSecond({ "720p": 0.48, "1080p": 0.72, "4K": 1.44 }),
  },
  {
    ...omni,
    id: "gemini-omni-1.2-flash",
    label: "Gemini Omni 1.2 Flash",
    duration: { minimum: 3, maximum: 15, default: 5 },
    pricing: perSecond({ "720p": 0.392, "1080p": 0.5824, "4K": 1.1704 }),
  },
  {
    id: "veo-3.1",
    label: "Veo 3.1",
    duration: { minimum: 8, maximum: 8, default: 8 },
    defaultResolution: "720p",
    aspectRatios: wideAndTall,
    aspectRatioWithFrames: true,
    maximumReferences: 3,
    pricing: {
      unit: "call",
      defaultQuality: "fast",
      prices: [
        { quality: "fast", resolution: "720p", usd: 0.3 },
        { quality: "fast", resolution: "1080p", usd: 0.4 },
        { quality: "fast", resolution: "4K", usd: 0.9 },
        { quality: "lite", resolution: "720p", usd: 0.15 },
        { quality: "lite", resolution: "1080p", usd: 0.25 },
        { quality: "lite", resolution: "4K", usd: 0.75 },
        { quality: "quality", resolution: "720p", usd: 1.85 },
        { quality: "quality", resolution: "1080p", usd: 1.9 },
        { quality: "quality", resolution: "4K", usd: 2.5 },
      ],
    },
  },
];
