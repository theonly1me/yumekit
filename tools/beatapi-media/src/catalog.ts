import { defaultModel, resolutionsOf, videoModels } from "./models/index.ts";
import { veoQualities, type VideoModel } from "./models/types.ts";
import { supportedDuration } from "./videoFields.ts";

export const keyVariable = "BEATAPI_API_KEY";
export const keyUrl = "https://beatapi.io/dashboard/apikeys";
export const billingUrl = "https://beatapi.io/dashboard/billing";

function referenceSettings(model: VideoModel) {
  return model.maximumReferences === undefined
    ? []
    : [
        {
          name: "reference_image_paths",
          label: "Reference pictures",
          kind: "image-files",
          maximum: model.maximumReferences,
        },
      ];
}

function pricesOf(model: VideoModel) {
  const pricing = model.pricing;
  if (pricing.unit === "call") {
    return pricing.prices.map(({ resolution, quality, usd }) => ({
      usd,
      unit: "call",
      when: { resolution, quality },
    }));
  }
  const prices = pricing.prices.map(({ resolution, usd }) => ({
    usd,
    unit: "second",
    when: { resolution },
  }));
  const threshold = pricing.doubleAfter;
  if (threshold === undefined) return prices;
  return [
    ...prices,
    ...pricing.prices.flatMap(({ resolution, usd }) => {
      const { maximum } = supportedDuration({ model, resolution });
      return Array.from(
        { length: Math.max(0, maximum - threshold) },
        (...[, index]) => ({
          usd: 2 * usd,
          unit: "second",
          when: { resolution, duration_seconds: String(threshold + index + 1) },
        }),
      );
    }),
  ];
}

function describeVideoModel(model: VideoModel) {
  return {
    id: model.id,
    label: model.label,
    capability: "video",
    is_default: model.id === defaultModel,
    accepts: [
      "first_frame",
      ...(model.firstFrameOnly ? [] : ["last_frame"]),
      ...(model.maximumReferences === undefined ? [] : ["reference_images"]),
    ],
    settings: [
      {
        name: "resolution",
        label: "Resolution",
        kind: "choice",
        choices: resolutionsOf(model),
        default: model.defaultResolution,
      },
      {
        name: "duration_seconds",
        label: "Length in seconds",
        kind: "whole-number",
        ...model.duration,
      },
      ...(model.pricing.unit === "call"
        ? [
            {
              name: "quality",
              label: "Quality",
              kind: "choice",
              choices: veoQualities,
              default: model.pricing.defaultQuality,
            },
          ]
        : []),
      ...(model.audioField === undefined
        ? []
        : [
            {
              name: "with_audio",
              label: "Make sound",
              kind: "switch",
              default: true,
            },
          ]),
      { name: "first_frame_path", label: "First frame", kind: "image-file" },
      ...(model.firstFrameOnly
        ? []
        : [
            {
              name: "last_frame_path",
              label: "Last frame",
              kind: "image-file",
            },
          ]),
      ...referenceSettings(model),
    ],
    prices: pricesOf(model),
    read_on: "2026-11-30",
    tested: false,
  };
}

export const catalog = {
  label: "BeatAPI",
  runs: "hosted",
  keys: [
    {
      variable: keyVariable,
      label: "BeatAPI API key",
      get_key_url: keyUrl,
      steps: [
        "Sign in to BeatAPI.",
        "Open API Keys in the dashboard and create a key.",
        "Copy the key and save it here.",
        "Add credits in the BeatAPI dashboard to use paid video models.",
      ],
    },
  ],
  models: videoModels.map(describeVideoModel),
};
