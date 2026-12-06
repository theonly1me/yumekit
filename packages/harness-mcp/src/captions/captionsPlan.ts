import {
  captionComponent,
  isCaptionTrack,
  type Asset,
  type Edit,
  type JsonObject,
  type ProjectSnapshot,
  type SceneClip,
  type Timeline,
  type Track,
} from "@yumekit/project";
import { uniqueId } from "../timeline/narrationPlan.js";

export interface VoiceClip {
  assetId: string;
  startFrame: number;
  durationFrames: number;
  assetStartFrame: number;
}

export interface CaptionsPlan {
  edits: Edit[];
  sceneIds: string[];
  clipIds: string[];
  trackId: string;
}

export function voiceClipsOf(options: {
  timeline: Timeline;
  assets: readonly Asset[];
  assetId: string | undefined;
}): VoiceClip[] {
  return options.timeline.tracks.flatMap((track) =>
    track.kind !== "audio"
      ? []
      : track.clips.flatMap((clip) => {
          const asset = options.assets.find((each) => each.id === clip.assetId);
          const wanted =
            options.assetId === undefined || options.assetId === clip.assetId;
          return asset?.hasWords === true && wanted
            ? [
                {
                  assetId: clip.assetId,
                  startFrame: clip.startFrame,
                  durationFrames: clip.durationFrames,
                  assetStartFrame: clip.assetStartFrame,
                },
              ]
            : [];
        }),
  );
}

function sceneIdsOf(timeline: Timeline): string[] {
  return timeline.tracks.flatMap((track) =>
    track.kind === "scene" ? track.clips.map((clip) => clip.sceneId) : [],
  );
}

function captionSceneIdOf(options: {
  snapshot: ProjectSnapshot;
  timeline: Timeline;
  assetId: string;
}): string | undefined {
  const usedElsewhere = options.snapshot.timelines
    .filter((each) => each.outputId !== options.timeline.outputId)
    .flatMap(sceneIdsOf);
  return options.snapshot.scenes.find(
    (scene) =>
      scene.source.kind === "kit" &&
      scene.source.component === captionComponent &&
      scene.source.props["assetId"] === options.assetId &&
      !usedElsewhere.includes(scene.id),
  )?.id;
}

function captionTrackOf(options: {
  snapshot: ProjectSnapshot;
  tracks: Track[];
}): Track | undefined {
  return options.tracks.find((track) =>
    isCaptionTrack({ track, scenes: options.snapshot.scenes }),
  );
}

export function planCaptions(options: {
  snapshot: ProjectSnapshot;
  timeline: Timeline;
  voiceClips: VoiceClip[];
  style: JsonObject;
}): CaptionsPlan {
  const { snapshot, timeline } = options;
  const assetIds = [...new Set(options.voiceClips.map((clip) => clip.assetId))];
  const takenSceneIds = snapshot.scenes.map((scene) => scene.id);
  const sceneIdByAsset = new Map(
    assetIds.map((assetId) => {
      const sceneId =
        captionSceneIdOf({ snapshot, timeline, assetId }) ??
        uniqueId({
          base: `captions-${assetId}-${timeline.outputId}`,
          taken: takenSceneIds,
        });
      takenSceneIds.push(sceneId);
      return [assetId, sceneId] as const;
    }),
  );
  const ourSceneIds = [...sceneIdByAsset.values()];
  const replacedSceneIds = [
    ...ourSceneIds,
    ...snapshot.scenes
      .filter(
        (scene) =>
          scene.source.kind === "kit" &&
          scene.source.component === captionComponent &&
          assetIds.some((assetId) => scene.source.props["assetId"] === assetId),
      )
      .map((scene) => scene.id),
  ];
  const tracks: Track[] = timeline.tracks.map((track) =>
    track.kind === "scene"
      ? {
          ...track,
          clips: track.clips.filter(
            (clip) => !replacedSceneIds.includes(clip.sceneId),
          ),
        }
      : track,
  );
  const takenClipIds = tracks.flatMap((track) =>
    track.clips.map((clip) => clip.id),
  );
  const existing = captionTrackOf({ snapshot, tracks: timeline.tracks });
  const trackId =
    existing?.id ??
    uniqueId({ base: "captions", taken: tracks.map((track) => track.id) });
  const newClips: SceneClip[] = options.voiceClips.flatMap((voice) => {
    const sceneId = sceneIdByAsset.get(voice.assetId);
    if (sceneId === undefined) return [];
    const id = uniqueId({
      base: `captions-${voice.assetId}`,
      taken: takenClipIds,
    });
    takenClipIds.push(id);
    return [
      {
        id,
        sceneId,
        startFrame: voice.startFrame,
        durationFrames: voice.durationFrames,
        sceneStartFrame: voice.assetStartFrame,
      },
    ];
  });
  const withClips: Track[] =
    existing === undefined
      ? [
          ...tracks,
          { id: trackId, kind: "scene", clips: newClips, role: "captions" },
        ]
      : tracks.map((track) =>
          track.id === trackId && track.kind === "scene"
            ? {
                ...track,
                clips: [...track.clips, ...newClips].sort(
                  (...[first, second]) => first.startFrame - second.startFrame,
                ),
              }
            : track,
        );
  const sceneEdits: Edit[] = assetIds.flatMap((assetId) => {
    const sceneId = sceneIdByAsset.get(assetId);
    return sceneId === undefined
      ? []
      : [
          {
            kind: "putScene",
            scene: {
              id: sceneId,
              title: "Captions",
              notes: "Made by set_captions.",
              source: {
                kind: "kit",
                component: captionComponent,
                props: { assetId, style: options.style },
              },
            },
          },
        ];
  });
  return {
    edits: [
      ...sceneEdits,
      { kind: "setTimeline", timeline: { ...timeline, tracks: withClips } },
    ],
    sceneIds: ourSceneIds,
    clipIds: newClips.map((clip) => clip.id),
    trackId,
  };
}
