export const mostSheetFrames = 60;

export function sheetFramesOf(options: {
  lengthFrames: number;
  framesPerSecond: number;
  everySeconds: number;
}): { frames: number[]; everySeconds: number } {
  const { lengthFrames, framesPerSecond } = options;
  const lengthSeconds = lengthFrames / framesPerSecond;
  const everySeconds = Math.max(
    options.everySeconds,
    Math.ceil((lengthSeconds / mostSheetFrames) * 10) / 10,
  );
  const frames: number[] = [];
  for (let step = 0; frames.length < mostSheetFrames; step += 1) {
    const frame = Math.round(step * everySeconds * framesPerSecond);
    if (frame >= lengthFrames) break;
    frames.push(frame);
  }
  return { frames, everySeconds };
}

export function framesAtSeconds(options: {
  seconds: number[];
  lengthFrames: number;
  framesPerSecond: number;
}): number[] {
  const lastFrame = Math.max(0, options.lengthFrames - 1);
  return options.seconds.map((time) =>
    Math.min(lastFrame, Math.round(time * options.framesPerSecond)),
  );
}
