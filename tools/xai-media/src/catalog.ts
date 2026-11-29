export const keyVariable = "XAI_API_KEY";
export const consoleUrl = "https://console.x.ai/";
export const defaultDuration = 8;
export const minimumDuration = 1;
export const maximumDuration = 15;
export const maximumReferences = 14;
export const defaultResolution = "480p";

const defaultModel = "grok-imagine-video-1.5";
const models = [
  {
    id: defaultModel,
    label: "Grok Imagine Video 1.5",
    supportsReferences: true,
    prices: [
      { resolution: "480p", usd: 0.08 },
      { resolution: "720p", usd: 0.14 },
      { resolution: "1080p", usd: 0.25 },
    ],
  },
  {
    id: "grok-imagine-video-1.5-lite",
    label: "Grok Imagine Video 1.5 Lite",
    supportsReferences: false,
    prices: [
      { resolution: "480p", usd: 0.02 },
      { resolution: "720p", usd: 0.03 },
      { resolution: "1080p", usd: 0.14 },
    ],
  },
];

export function modelOf(id: string | undefined) {
  return models.find((model) => model.id === (id ?? defaultModel));
}

export const catalog = {
  label: "xAI",
  runs: "hosted",
  keys: [
    {
      variable: keyVariable,
      label: "xAI API key",
      get_key_url: consoleUrl,
      steps: [
        "Sign in to the xAI Console.",
        "Open API Keys and create an inference key.",
        "Copy the key and save it here.",
        "Set up billing for video generation.",
      ],
    },
  ],
  models: models.map((model) => ({
    id: model.id,
    label: model.label,
    capability: "video",
    is_default: model.id === defaultModel,
    accepts: model.supportsReferences
      ? ["first_frame", "last_frame", "reference_images"]
      : ["first_frame"],
    settings: [
      {
        name: "resolution",
        label: "Resolution",
        kind: "choice",
        choices: model.prices.map((price) => price.resolution),
        default: defaultResolution,
      },
      {
        name: "duration_seconds",
        label: "Length in seconds",
        kind: "whole-number",
        minimum: minimumDuration,
        maximum: maximumDuration,
        default: defaultDuration,
      },
      {
        name: "with_audio",
        label: "Make sound",
        kind: "switch",
        default: true,
      },
      { name: "first_frame_path", label: "First frame", kind: "image-file" },
      ...(model.supportsReferences
        ? [
            {
              name: "last_frame_path",
              label: "Last frame",
              kind: "image-file",
            },
            {
              name: "reference_image_paths",
              label: "Reference pictures",
              kind: "image-files",
              maximum: maximumReferences,
            },
          ]
        : []),
    ],
    prices: model.prices.map((price) => ({
      usd: price.usd,
      unit: "second",
      when: { resolution: price.resolution },
    })),
    read_on: "2026-11-29",
    tested: false,
  })),
};
