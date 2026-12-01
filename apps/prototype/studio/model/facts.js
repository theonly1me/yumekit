export function placedClips(timeline) {
  return timeline.tracks.flatMap((track) =>
    track.clips.map((clip) => ({ track, clip })),
  );
}

export function findClip(options) {
  const { timeline, clipId } = options;
  return placedClips(timeline).find((placed) => placed.clip.id === clipId);
}

export function trackOf(options) {
  const { timeline, trackId } = options;
  return timeline.tracks.find((track) => track.id === trackId);
}

export function endOf(clip) {
  return clip.start + clip.duration;
}

export function endFrame(timeline) {
  return Math.max(0, ...placedClips(timeline).map(({ clip }) => endOf(clip)));
}

export function clipAt(options) {
  const { track, frame } = options;
  return track.clips.find((clip) => clip.start <= frame && frame < endOf(clip));
}

export function assetById(options) {
  const { assets, assetId } = options;
  return assets.find((asset) => asset.id === assetId);
}

export function shotOfClip(options) {
  const { clip, assets, shots } = options;
  const asset = assetById({ assets, assetId: clip.assetId });
  return shots.find((shot) => shot.id === asset?.shotId);
}

export function overlapsOther(options) {
  const { track, clipId, start, duration } = options;
  return track.clips.some(
    (other) =>
      other.id !== clipId &&
      start < endOf(other) &&
      other.start < start + duration,
  );
}

export function usedAssetIds(timeline) {
  return new Set(
    placedClips(timeline)
      .map(({ clip }) => clip.assetId)
      .filter((assetId) => assetId !== undefined),
  );
}

export function acceptsAsset(options) {
  const { track, asset } = options;
  if (track.kind === "video") {
    return asset.kind === "picture" || asset.kind === "clip";
  }
  return track.kind === asset.kind;
}

export function sortClips(track) {
  track.clips.sort((...[first, second]) => first.start - second.start);
}
