import type { Timeline } from "@yumekit/project";
import { fail, succeed, type Outcome } from "../../outcome.js";
import { loadOutput } from "../../project/loadOutput.js";
import type { RenderFailure } from "../../renderFailure.js";
import { duckPairsOf, type DuckPair } from "../duckingGraph.js";
import { findFfmpeg } from "../findFfmpeg.js";
import { levelingOf, measureMix } from "../loudness.js";
import { outputMixerOf, type OutputMixer } from "../outputMix.js";
import { decodeMix, measureSampleRate } from "./decodeMix.js";
import { duckDipOf, type DuckDip } from "./duckDip.js";

export interface TrackSound {
  trackId: string;
  aloneLufs: number;
  duck?: DuckDip & { underTrackId: string };
}

function withoutDucking(timeline: Timeline): Timeline {
  return {
    ...timeline,
    tracks: timeline.tracks.map((track) =>
      track.kind === "audio"
        ? {
            id: track.id,
            kind: "audio",
            clips: track.clips,
          }
        : track,
    ),
  };
}

type SoloMixer = (options: {
  timeline?: Timeline;
  soloTrackId: string;
}) => ReturnType<OutputMixer>;

async function duckOf(options: {
  soloMixOf: SoloMixer;
  pair: DuckPair;
  plain: Timeline;
}): Promise<TrackSound["duck"]> {
  const { soloMixOf, pair, plain } = options;
  const mixes = [
    soloMixOf({ timeline: plain, soloTrackId: pair.trackId }),
    soloMixOf({ soloTrackId: pair.trackId }),
    soloMixOf({ timeline: plain, soloTrackId: pair.keyTrackId }),
  ];
  const [dry, ducked, key] = await Promise.all(
    mixes.map((mix) =>
      mix === undefined ? Promise.resolve(undefined) : decodeMix(mix),
    ),
  );
  if (dry === undefined || ducked === undefined || key === undefined) {
    return undefined;
  }
  const dip = duckDipOf({
    dry,
    ducked,
    key,
    sampleRate: measureSampleRate,
    thresholdDecibels: pair.settings.thresholdDecibels,
  });
  return { ...dip, underTrackId: pair.keyTrackId };
}

async function aloneLufsOf(options: {
  soloMixOf: SoloMixer;
  plain: Timeline;
  trackId: string;
  gainDecibels: number;
}): Promise<number | undefined> {
  const mix = options.soloMixOf({
    timeline: options.plain,
    soloTrackId: options.trackId,
  });
  const loudness = mix === undefined ? undefined : await measureMix(mix);
  return loudness === undefined
    ? undefined
    : Math.round((loudness.integratedLufs + options.gainDecibels) * 10) / 10;
}

export async function measureTrackSound(options: {
  folder: string;
  outputId: string;
}): Promise<Outcome<TrackSound[], RenderFailure>> {
  const loaded = await loadOutput(options);
  if (!loaded.ok) return loaded;
  const ffmpegFailure = await findFfmpeg();
  if (ffmpegFailure !== undefined) return fail(ffmpegFailure);
  const { timeline, frameCount } = loaded.value;
  const mixOf = await outputMixerOf(loaded.value);
  const range = { firstFrame: 0, frameCount };
  const soloMixOf: SoloMixer = (solo) =>
    mixOf({ range, firstInputIndex: 0, ...solo });
  const wholeMix = mixOf({ range, firstInputIndex: 0 });
  const wholeLoudness =
    wholeMix === undefined ? undefined : await measureMix(wholeMix);
  const gainDecibels =
    wholeLoudness === undefined ? 0 : levelingOf(wholeLoudness).gainDecibels;
  const plain = withoutDucking(timeline);
  const audioTrackIds = timeline.tracks.flatMap((track) =>
    track.kind === "audio" && track.clips.length > 0 ? [track.id] : [],
  );
  const pairs = duckPairsOf({
    tracks: timeline.tracks,
    trackIdsWithClips: new Set(audioTrackIds),
  });
  const sounds = await Promise.all(
    audioTrackIds.map(async (trackId): Promise<TrackSound | undefined> => {
      const pair = pairs.find((candidate) => candidate.trackId === trackId);
      const [aloneLufs, duck] = await Promise.all([
        aloneLufsOf({ soloMixOf, plain, trackId, gainDecibels }),
        pair === undefined
          ? Promise.resolve(undefined)
          : duckOf({ soloMixOf, pair, plain }),
      ]);
      if (aloneLufs === undefined) return undefined;
      return duck === undefined
        ? { trackId, aloneLufs }
        : { trackId, aloneLufs, duck };
    }),
  );
  return succeed(
    sounds.flatMap((sound) => (sound === undefined ? [] : [sound])),
  );
}
