import { platforms as platformList } from "../../data.js";

export { lengths } from "../../data.js";

export const platforms = platformList.map((platform) => ({
  id: platform.id,
  name: platform.name,
  ratio: platform.shape,
  width: platform.width,
  height: platform.height,
}));

export function platformOf(platformId) {
  return (
    platforms.find((platform) => platform.id === platformId) ?? platforms[0]
  );
}

export function needsReframe(platform) {
  return platform.ratio !== "16:9";
}

export function artWidthShare(platform) {
  return Math.max(1, (16 / 9) * (platform.height / platform.width));
}

export function chosenPlatforms(platformIds) {
  return platforms.filter((platform) => platformIds.includes(platform.id));
}
