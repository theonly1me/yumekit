import type { Track } from "@yumekit/project";

export const sidechainSettings =
  "sidechaincompress=threshold=0.05:ratio=4:attack=20:release=300";

export interface LabeledClip {
  trackId: string;
  label: string;
}

export interface DuckingGraph {
  filters: string[];
  mixLabels: string[];
}

interface DuckPair {
  trackId: string;
  keyTrackId: string;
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

function pairsOf(options: {
  tracks: Track[];
  clips: LabeledClip[];
}): DuckPair[] {
  const hasClips = (trackId: string) =>
    options.clips.some((clip) => clip.trackId === trackId);
  const candidates = options.tracks.flatMap((track) =>
    track.kind === "audio" &&
    track.duckUnder !== undefined &&
    track.duckUnder !== track.id &&
    hasClips(track.id) &&
    hasClips(track.duckUnder)
      ? [{ trackId: track.id, keyTrackId: track.duckUnder }]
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
  const pairs = pairsOf(options);
  const keyIds = [...new Set(pairs.map((pair) => pair.keyTrackId))];
  const busTrackIds = new Set([
    ...keyIds,
    ...pairs.map((pair) => pair.trackId),
  ]);
  const filters: string[] = [];
  const mixLabels = clips
    .filter((clip) => !busTrackIds.has(clip.trackId))
    .map((clip) => clip.label);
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
    mixLabels.push(mainLabel);
    for (const [userIndex, user] of users.entries()) {
      const busInputs = labelsOf({ clips, trackId: user.trackId });
      const busLabel = `[bus${String(keyIndex)}u${String(userIndex)}]`;
      const duckedLabel = `[ducked${String(keyIndex)}u${String(userIndex)}]`;
      const paddedLabel = `[padded${String(keyIndex)}u${String(userIndex)}]`;
      filters.push(
        `${joined(busInputs)}anull${busLabel}`,
        `${keyLabels[userIndex] ?? ""}apad${paddedLabel}`,
        `${busLabel}${paddedLabel}${sidechainSettings}${duckedLabel}`,
      );
      mixLabels.push(duckedLabel);
    }
  }
  return { filters, mixLabels };
}
