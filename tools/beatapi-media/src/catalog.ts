export const keyVariable = "BEATAPI_API_KEY";
export const keyUrl = "https://beatapi.io/dashboard/apikeys";
export const billingUrl = "https://beatapi.io/dashboard/billing";

export const defaultDuration = 5;
export const minimumDuration = 4;
export const maximumDuration = 30;

const defaultModel = "seedance-2.5";

const videoModels = [
  {
    id: defaultModel,
    label: "Seedance 2.5",
    defaultResolution: "720p",
    maximumReferences: 30,
    prices: [
      { resolution: "480p", usd: 0.097 },
      { resolution: "720p", usd: 0.196 },
      { resolution: "1080p", usd: 0.484 },
    ],
  },
  {
    id: "magi-2",
    label: "MAGI-2",
    defaultResolution: "1080p",
    maximumReferences: 10,
    prices: [{ resolution: "1080p", usd: 0.088 }],
  },
];

export function videoModelOf(id: string | undefined) {
  return videoModels.find((model) => model.id === (id ?? defaultModel));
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
  models: videoModels.map((model) => ({
    id: model.id,
    label: model.label,
    capability: "video",
    is_default: model.id === defaultModel,
    accepts: ["first_frame", "last_frame", "reference_images"],
    settings: [
      {
        name: "resolution",
        label: "Resolution",
        kind: "choice",
        choices: model.prices.map((price) => price.resolution),
        default: model.defaultResolution,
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
      { name: "last_frame_path", label: "Last frame", kind: "image-file" },
      {
        name: "reference_image_paths",
        label: "Reference pictures",
        kind: "image-files",
        maximum: model.maximumReferences,
      },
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
