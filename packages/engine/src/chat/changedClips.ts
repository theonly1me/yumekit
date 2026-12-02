import type { ProjectSnapshot } from "@yumekit/project";

function clipRecords(snapshot: ProjectSnapshot): Map<string, string> {
  return new Map(
    snapshot.timelines.flatMap((timeline) =>
      timeline.tracks.flatMap((track) =>
        track.clips.map((clip) => {
          const content = { ...clip };
          delete content.madeBy;
          return [
            `${timeline.outputId}/${clip.id}`,
            JSON.stringify(content),
          ] as const;
        }),
      ),
    ),
  );
}

export function changedClipIdsOf(options: {
  before: ProjectSnapshot;
  after: ProjectSnapshot;
}): string[] {
  const before = clipRecords(options.before);
  const changed = [...clipRecords(options.after)].flatMap(([key, content]) =>
    before.get(key) === content ? [] : [key.slice(key.indexOf("/") + 1)],
  );
  return [...new Set(changed)];
}
