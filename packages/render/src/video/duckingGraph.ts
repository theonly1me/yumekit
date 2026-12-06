import {
  duckingSettingsOf,
  type DuckingSettings,
  type Track,
} from "@yumekit/project";

const duckingRatio = 20;

export interface LabeledClip {
  trackId: string;
  label: string;
}

export interface DuckingGraph {
  filters: string[];
  mixLabels: LabeledClip[];
}

export interface DuckPair {
  trackId: string;
  keyTrackId: string;
  settings: DuckingSettings;
}

function amplitudeOf(decibels: number): number {
  return 10 ** (decibels / 20);
}

function rounded(value: number): string {
  return String(Math.round(value * 1_000_000) / 1_000_000);
}

export function sidechainFilterOf(settings: DuckingSettings): string {
  const wetShare = 1 - amplitudeOf(-settings.depthDecibels);
  return [
    `sidechaincompress=threshold=${rounded(amplitudeOf(settings.thresholdDecibels))}`,
    `ratio=${String(duckingRatio)}`,
    `attack=${rounded(settings.attackMilliseconds)}`,
    `release=${rounded(settings.releaseMilliseconds)}`,
    `mix=${rounded(wetShare)}`,
  ].join(":");
}

function labelsOf(options: {
  clips: LabeledClip[];
  trackId: string;
}): string[] {
  return options.clips
    .filter((clip) => clip.trackId === options.trackId)
    .map((clip) => clip.label);
}

function joined(labels: string[]): string {
  return labels.length === 1
    ? labels.join("")
    : `${labels.join("")}amix=inputs=${String(labels.length)}:normalize=0:duration=longest,`;
}

export function duckPairsOf(options: {
  tracks: Track[];
  trackIdsWithClips: Set<string>;
}): DuckPair[] {
  const { trackIdsWithClips } = options;
  const candidates = options.tracks.flatMap((track) =>
    track.kind === "audio" &&
    track.duckUnder !== undefined &&
    track.duckUnder !== track.id &&
    trackIdsWithClips.has(track.id) &&
    trackIdsWithClips.has(track.duckUnder)
      ? [
          {
            trackId: track.id,
            keyTrackId: track.duckUnder,
            settings: duckingSettingsOf(track.ducking),
          },
        ]
      : [],
  );
  const keyIds = new Set(candidates.map((pair) => pair.keyTrackId));
  return candidates.filter((pair) => !keyIds.has(pair.trackId));
}

export function duckingGraphOf(options: {
  tracks: Track[];
  clips: LabeledClip[];
}): DuckingGraph {
  const { clips } = options;
  const pairs = duckPairsOf({
    tracks: options.tracks,
    trackIdsWithClips: new Set(clips.map((clip) => clip.trackId)),
  });
  const keyIds = [...new Set(pairs.map((pair) => pair.keyTrackId))];
  const busTrackIds = new Set([
    ...keyIds,
    ...pairs.map((pair) => pair.trackId),
  ]);
  const filters: string[] = [];
  const mixLabels = clips.filter((clip) => !busTrackIds.has(clip.trackId));
  for (const [keyIndex, keyId] of keyIds.entries()) {
    const users = pairs.filter((pair) => pair.keyTrackId === keyId);
    const keyLabels = users.map(
      (...[, userIndex]) => `[key${String(keyIndex)}u${String(userIndex)}]`,
    );
    const mainLabel = `[key${String(keyIndex)}main]`;
    const keyInputs = labelsOf({ clips, trackId: keyId });
    filters.push(
      `${joined(keyInputs)}asplit=${String(users.length + 1)}${mainLabel}${keyLabels.join("")}`,
    );
    mixLabels.push({ trackId: keyId, label: mainLabel });
    for (const [userIndex, user] of users.entries()) {
      const busInputs = labelsOf({ clips, trackId: user.trackId });
      const busLabel = `[bus${String(keyIndex)}u${String(userIndex)}]`;
      const duckedLabel = `[ducked${String(keyIndex)}u${String(userIndex)}]`;
      const paddedLabel = `[padded${String(keyIndex)}u${String(userIndex)}]`;
      filters.push(
        `${joined(busInputs)}anull${busLabel}`,
        `${keyLabels[userIndex] ?? ""}apad${paddedLabel}`,
        `${busLabel}${paddedLabel}${sidechainFilterOf(user.settings)}${duckedLabel}`,
      );
      mixLabels.push({ trackId: user.trackId, label: duckedLabel });
    }
  }
  return { filters, mixLabels };
}
