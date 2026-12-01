export const videoStyleIds = ["graphics", "ai-video", "mix"] as const;

export type VideoStyleId = (typeof videoStyleIds)[number];

export interface VideoStyleChoice {
  id: VideoStyleId;
  name: string;
  line: string;
}

export const videoStyleChoices: readonly VideoStyleChoice[] = [
  {
    id: "graphics",
    name: "Graphics",
    line: "Each scene is drawn by code. It is exact, and it costs nothing.",
  },
  {
    id: "ai-video",
    name: "AI video",
    line: "Each scene is a video clip from a video model. It looks real, and it costs money.",
  },
  {
    id: "mix",
    name: "Mix",
    line: "The AI picks for each scene: graphics for words and numbers, a video clip for a real shot.",
  },
];

export function usesAiVideo(videoStyle: VideoStyleId): boolean {
  return videoStyle !== "graphics";
}
