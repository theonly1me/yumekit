const shortestFadeFrames = 3;
const frameTolerance = 1e-6;

export function flashOpacityOf(options: {
  frame: number;
  framesPerSecond: number;
  at: number;
  seconds: number;
}): number {
  const { frame, framesPerSecond } = options;
  const firstFrame = Math.ceil(options.at * framesPerSecond - frameTolerance);
  const fadeFrames = Math.max(
    shortestFadeFrames,
    Math.round(options.seconds * framesPerSecond),
  );
  const framesSince = frame - firstFrame;
  if (framesSince < 0 || framesSince >= fadeFrames) return 0;
  return 1 - framesSince / fadeFrames;
}
