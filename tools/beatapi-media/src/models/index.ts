import { googleModels } from "./google.ts";
import { klingModels } from "./kling.ts";
import { minimaxModels } from "./minimax.ts";
import { seedanceModels } from "./seedance.ts";
import {
  cinemaShapes,
  commonShapes,
  perSecond,
  type VideoModel,
} from "./types.ts";

const wan = {
  defaultResolution: "720p",
  aspectRatios: commonShapes,
  aspectRatioWithFrames: true,
} as const;

const otherModels: readonly VideoModel[] = [
  {
    ...wan,
    id: "wan-3.0",
    label: "Wan 3.0",
    duration: { minimum: 2, maximum: 30, default: 5 },
    pricing: perSecond({ "480p": 0.284, "720p": 0.568, "1080p": 1.088 }),
  },
  {
    ...wan,
    id: "wan-3.0-prime",
    label: "Wan 3.0 Prime",
    duration: { minimum: 4, maximum: 30, default: 5 },
    pricing: perSecond({ "480p": 0.416, "720p": 0.84, "1080p": 1.68 }),
  },
  {
    id: "happyhorse-1.1",
    label: "HappyHorse 1.1",
    duration: { minimum: 3, maximum: 15, default: 5 },
    defaultResolution: "720p",
    aspectRatios: commonShapes,
    firstFrameOnly: true,
    maximumReferences: 9,
    pricing: perSecond({ "720p": 0.96, "1080p": 1.24 }),
  },
  {
    id: "grok-imagine-video-1.5",
    label: "Grok Imagine Video 1.5",
    duration: { minimum: 1, maximum: 15, default: 8 },
    defaultResolution: "480p",
    aspectRatios: ["16:9", "9:16", "1:1", "3:2", "2:3"],
    firstFrameOnly: true,
    maximumReferences: 7,
    referenceLimitAtResolution: { resolution: "1080p", maximum: 1 },
    maximumPromptLength: 4096,
    pricing: perSecond({ "480p": 0.2, "720p": 0.4, "1080p": 0.72 }),
  },
  {
    id: "magi-2",
    label: "MAGI-2",
    duration: { minimum: 4, maximum: 30, default: 5 },
    defaultResolution: "1080p",
    aspectRatios: cinemaShapes,
    maximumReferences: 10,
    audioField: "generate_audio",
    pricing: perSecond({ "1080p": 0.704 }),
  },
];

export const defaultModel = "seedance-2.5";

export const videoModels = [
  ...seedanceModels,
  ...minimaxModels,
  ...klingModels,
  ...googleModels,
  ...otherModels,
];

export function videoModelOf(id: string | undefined) {
  return videoModels.find((model) => model.id === (id ?? defaultModel));
}

export function resolutionsOf(model: VideoModel): string[] {
  return [...new Set(model.pricing.prices.map((price) => price.resolution))];
}
