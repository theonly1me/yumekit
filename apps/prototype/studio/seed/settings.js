export const leadModels = ["Default", "Opus", "Sonnet"];

export const efforts = [
  ["low", "Low: fastest"],
  ["medium", "Medium"],
  ["high", "High"],
  ["max", "Max"],
];

export const mediaKinds = [
  {
    id: "image",
    name: "Pictures",
    options: [
      ["openai", "GPT Image"],
      ["gemini", "Gemini image"],
      ["sample", "Sample pictures"],
    ],
  },
  {
    id: "speech",
    name: "Voice",
    options: [
      ["openai", "OpenAI voice"],
      ["sample", "Sample voice"],
    ],
  },
  { id: "music", name: "Music", options: [["sample", "Sample music"]] },
  {
    id: "video",
    name: "Video clips",
    options: [
      ["gemini", "Omni 1.2 Flash"],
      ["fal", "Seedance 2.5"],
      ["sample", "Sample clip"],
    ],
  },
  { id: "sound", name: "Sounds", options: [["sample", "Sample sounds"]] },
  {
    id: "talking",
    name: "Talking clips",
    options: [
      ["fal", "Talking head"],
      ["sample", "Sample clip"],
    ],
  },
  {
    id: "review",
    name: "Critic picture review",
    options: [
      ["off", "Off"],
      ["gemini", "Gemini vision"],
    ],
  },
  {
    id: "sharper",
    name: "Sharper copy",
    options: [
      ["fal", "Upscale"],
      ["off", "Off"],
    ],
  },
];

export function firstSettings() {
  return {
    agentId: "claude-code",
    leadModel: "Default",
    effort: "high",
    criticModel: "Default",
    access: "yumekit-only",
    every: { budget: 8, seconds: 120 },
    own: undefined,
    secondsUsed: 18,
    videoStyle: "mix",
    look: "midnight",
    betweenScenes: "fade",
    folders: ["~/Movies/Bell references"],
    rules: [
      { id: "web-wikipedia", text: "Open pages on wikipedia.org" },
      { id: "run-ffmpeg", text: "Run ffmpeg in this project folder" },
    ],
    approveFirst: true,
    checks: "careful",
    calm: false,
    services: {
      image: "openai",
      speech: "openai",
      music: "sample",
      video: "gemini",
      sound: "sample",
      talking: "sample",
      review: "gemini",
      sharper: "off",
    },
    openKind: undefined,
    openTool: undefined,
    gateway: undefined,
    keys: { gemini: true, fal: false, openai: true },
    message: undefined,
  };
}
