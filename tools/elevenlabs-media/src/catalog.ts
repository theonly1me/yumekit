import type { Voice } from "./voices.ts";

export const keyVariable = "ELEVENLABS_API_KEY";
export const getKeyUrl = "https://elevenlabs.io/app/settings/api-keys";

const defaultModel = "eleven_multilingual_v2";

export const speechModels = [
  {
    id: defaultModel,
    label: "Eleven Multilingual v2",
    characterLimit: 10_000,
    takesLanguage: false,
    usdPerThousandCharacters: 0.08,
  },
  {
    id: "eleven_v4",
    label: "Eleven v4",
    characterLimit: 100_000,
    takesLanguage: true,
    usdPerThousandCharacters: 0.08,
  },
  {
    id: "eleven_v3",
    label: "Eleven v3",
    characterLimit: 5_000,
    takesLanguage: true,
    usdPerThousandCharacters: 0.08,
  },
  {
    id: "eleven_flash_v2_5",
    label: "Eleven Flash v2.5",
    characterLimit: 40_000,
    takesLanguage: true,
    usdPerThousandCharacters: 0.04,
  },
];

export const alignModel = {
  id: "scribe_v2",
  label: "Scribe v2",
  usdPerMinute: 0.0033,
};

export type SpeechModel = (typeof speechModels)[number];

export function speechModelOf(model: string | undefined) {
  return speechModels.find((entry) => entry.id === (model ?? defaultModel));
}

const voiceLines: Record<Voice["category"], string> = {
  cloned: "Your cloned voice",
  professional: "Your professional voice clone",
  generated: "Your designed voice",
  premade: "A voice of ElevenLabs",
  other: "A voice in your ElevenLabs library",
};

function voiceSettingOf(voices: Voice[]) {
  const [first] = voices;
  if (first === undefined) return [];
  return [
    {
      name: "voice",
      label: "Voice",
      kind: "choice",
      choices: voices.map((voice) => voice.id),
      default: first.id,
      choice_details: voices.map((voice) => ({
        choice: voice.id,
        label: voice.name,
        line: voiceLines[voice.category],
        approved: true,
      })),
    },
  ];
}

export function catalogOf(voices: Voice[]) {
  return {
    label: "ElevenLabs",
    runs: "hosted",
    keys: [
      {
        variable: keyVariable,
        label: "ElevenLabs API key",
        get_key_url: getKeyUrl,
        steps: [
          "Sign in to ElevenLabs.",
          "Open the API keys page in Settings, and create a key with access to text to speech and voices.",
          "Copy the key and save it here.",
        ],
      },
    ],
    models: [
      ...speechModels.map((model) => ({
        id: model.id,
        label: model.label,
        capability: "speech",
        is_default: model.id === defaultModel,
        settings: voiceSettingOf(voices),
        prices: [
          {
            usd: model.usdPerThousandCharacters,
            unit: "thousand-characters",
            when: {},
          },
        ],
        read_on: "2026-12-05",
        tested: false,
      })),
      {
        id: alignModel.id,
        label: alignModel.label,
        capability: "align",
        is_default: true,
        settings: [],
        prices: [{ usd: alignModel.usdPerMinute, unit: "minute", when: {} }],
        read_on: "2026-12-06",
        tested: false,
      },
    ],
  };
}
