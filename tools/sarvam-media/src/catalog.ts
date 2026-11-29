import { bulbulV3Voices } from "./bulbulV3Voices.ts";
import { bulbulV4HindiVoices } from "./bulbulV4HindiVoices.ts";
import { bulbulV4OtherVoices } from "./bulbulV4OtherVoices.ts";

export const keyVariable = "SARVAM_API_KEY";
export const getKeyUrl = "https://indus.sarvam.ai/";
export const defaultLanguage = "en-IN";
export const languageCodes = [
  defaultLanguage,
  "bn-IN",
  "gu-IN",
  "hi-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "od-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
] as const;

const rupeesPerDollar = 93.9234;
const defaultModel = "bulbul:v4-flash";
const defaultFlashVoice = "shubh_enhi_ads";
const flashVoiceChoices = [
  defaultFlashVoice,
  "aditi_en_stories",
  "arnab_bn_conversation",
  "bhavik_gu_conversation",
  "chaitra_kn_narration",
  "gokul_ta_narration",
  "harpreet_pa_narration",
  "kavitha_te_narration",
  "mrunal_mr_narration",
  "shubh_hi_stories_mixed",
  "simran_en_customer",
];

export const speechModels = [
  {
    id: defaultModel,
    label: "Bulbul v4 Flash",
    voices: [...bulbulV4OtherVoices, ...bulbulV4HindiVoices],
    voiceChoices: flashVoiceChoices,
    defaultVoice: defaultFlashVoice,
    usdPerThousandCharacters: 1 / rupeesPerDollar,
  },
  {
    id: "bulbul:v3",
    label: "Bulbul v3",
    voices: bulbulV3Voices,
    voiceChoices: bulbulV3Voices,
    defaultVoice: "shubh",
    usdPerThousandCharacters: 3 / rupeesPerDollar,
  },
];

export function speechModelOf(model: string | undefined) {
  return speechModels.find((entry) => entry.id === (model ?? defaultModel));
}

export const catalog = {
  label: "Sarvam AI",
  runs: "hosted",
  keys: [
    {
      variable: keyVariable,
      label: "Sarvam AI API key",
      get_key_url: getKeyUrl,
      steps: [
        "Sign in to the Sarvam AI dashboard.",
        "Open API Keys and create a key.",
        "Copy the key and save it here.",
      ],
    },
  ],
  models: speechModels.map((model) => ({
    id: model.id,
    label: model.label,
    capability: "speech",
    is_default: model.id === defaultModel,
    settings: [
      {
        name: "language_code",
        label: "Language",
        kind: "choice",
        choices: [...languageCodes],
        default: defaultLanguage,
      },
      {
        name: "voice",
        label: "Voice",
        kind: "choice",
        choices: model.voiceChoices,
        default: model.defaultVoice,
      },
    ],
    prices: [
      {
        usd: model.usdPerThousandCharacters,
        unit: "thousand-characters",
        when: {},
      },
    ],
    read_on: "2026-11-29",
    tested: false,
  })),
};
