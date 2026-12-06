import { useCallback, useEffect, useRef } from "react";
import type { EngineClient } from "../engine/engineClient.js";
import type { AudioClip } from "../engine/snapshot.js";
import {
  pageClock,
  type PlaybackClock,
  type PlaybackRun,
} from "./playbackClock.js";
import { fadeEnvelopeOf } from "./fadeEnvelope.js";
import { soundStartsOf } from "./soundStarts.js";
import { useSoundBuffers } from "./useSoundBuffers.js";

const loudestVolume = 1;
const scheduleGuardSeconds = 0.02;

function volumeOf(gainDecibels: number): number {
  return Math.min(loudestVolume, 10 ** (gainDecibels / 20));
}

export function useSoundOutput(): () => PlaybackClock {
  const output = useRef<AudioContext>(undefined);
  useEffect(
    () => () => {
      output.current?.close().catch(() => undefined);
      output.current = undefined;
    },
    [],
  );
  return useCallback(() => {
    try {
      if (output.current === undefined || output.current.state === "closed") {
        output.current = new AudioContext();
      }
    } catch {
      return pageClock;
    }
    const context = output.current;
    if (context.state !== "running") context.resume().catch(() => undefined);
    return { kind: "sound", context };
  }, []);
}

export function useSound(options: {
  client: EngineClient;
  clips: AudioClip[];
  framesPerSecond: number;
  run: PlaybackRun | undefined;
}) {
  const { client, clips, framesPerSecond, run } = options;
  const buffers = useSoundBuffers({
    client,
    assetIds: clips.map((clip) => clip.assetId),
  });

  useEffect(() => {
    if (run?.clock.kind !== "sound") return;
    const { context } = run.clock;
    const playing = soundStartsOf({
      clips: clips.filter((clip) => buffers.has(clip.assetId)),
      run,
      framesPerSecond,
      earliestSeconds: context.currentTime + scheduleGuardSeconds,
    }).flatMap((start) => {
      const buffer = buffers.get(start.clip.assetId);
      if (buffer === undefined) return [];
      const source = new AudioBufferSourceNode(context, { buffer });
      const volume = new GainNode(context);
      const [first, ...ramps] = fadeEnvelopeOf({
        start,
        framesPerSecond,
        volume: volumeOf(start.clip.gainDecibels),
      });
      if (first !== undefined) {
        volume.gain.setValueAtTime(first.gain, first.atSeconds);
      }
      for (const point of ramps) {
        volume.gain.linearRampToValueAtTime(point.gain, point.atSeconds);
      }
      source.connect(volume).connect(context.destination);
      source.start(
        start.whenSeconds,
        start.offsetSeconds,
        start.durationSeconds,
      );
      return [{ source, volume }];
    });
    return () => {
      for (const { source, volume } of playing) {
        source.stop();
        source.disconnect();
        volume.disconnect();
      }
    };
  }, [run, clips, buffers, framesPerSecond]);
}
