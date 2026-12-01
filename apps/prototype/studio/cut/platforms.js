export const platforms = [
  { id: "youtube", name: "YouTube", ratio: "16:9", shape: "wide" },
  { id: "tiktok", name: "TikTok", ratio: "9:16", shape: "tall" },
  { id: "instagram", name: "Instagram Reel", ratio: "9:16", shape: "tall" },
];

export function platformOf(platformId) {
  return (
    platforms.find((platform) => platform.id === platformId) ?? platforms[0]
  );
}
