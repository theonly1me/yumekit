import { useCallback, useEffect, useRef, useState } from "react";
import {
  frameOfRun,
  heardSecondsOf,
  isClockRunning,
  pageClock,
  runFrom,
  type PlaybackClock,
  type PlaybackRun,
} from "./playbackClock.js";

const stalledClockMilliseconds = 1_000;

export function usePlayback(options: {
  frame: number;
  frameCount: number;
  framesPerSecond: number;
  setFrame: (frame: number) => void;
  wakeSound: () => PlaybackClock;
}) {
  const { frame, frameCount, framesPerSecond, setFrame, wakeSound } = options;
  const [run, setRun] = useState<PlaybackRun>();
  const liveRun = useRef<PlaybackRun | undefined>(undefined);
  const changeRun = useCallback((next: PlaybackRun | undefined) => {
    liveRun.current = next;
    setRun(next);
  }, []);
  const lastFrame = Math.max(0, frameCount - 1);

  useEffect(() => {
    if (run === undefined) return;
    let animation = 0;
    let shownFrame = run.startFrame;
    let stalledSince: number | undefined;
    const tick = (now: number) => {
      if (liveRun.current !== run) return;
      stalledSince = isClockRunning(run.clock)
        ? undefined
        : (stalledSince ?? now);
      if (
        stalledSince !== undefined &&
        now - stalledSince > stalledClockMilliseconds
      ) {
        changeRun(runFrom({ startFrame: shownFrame, clock: pageClock }));
        return;
      }
      const next = Math.max(
        shownFrame,
        frameOfRun({
          run,
          heardSeconds: heardSecondsOf(run.clock),
          framesPerSecond,
        }),
      );
      if (next >= lastFrame) {
        setFrame(lastFrame);
        changeRun(undefined);
        return;
      }
      shownFrame = next;
      setFrame(next);
      animation = window.requestAnimationFrame(tick);
    };
    animation = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(animation);
    };
  }, [run, framesPerSecond, lastFrame, setFrame, changeRun]);

  const pause = useCallback(() => {
    changeRun(undefined);
  }, [changeRun]);

  const toggle = useCallback(() => {
    if (run !== undefined) {
      changeRun(undefined);
      return;
    }
    if (frameCount === 0) return;
    changeRun(
      runFrom({
        startFrame: frame >= lastFrame ? 0 : frame,
        clock: wakeSound(),
      }),
    );
  }, [run, frame, frameCount, lastFrame, changeRun, wakeSound]);

  return { run, isPlaying: run !== undefined, toggle, pause };
}
