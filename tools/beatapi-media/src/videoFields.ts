import type { VideoModel } from "./models/types.ts";

function ratioOf(shape: string): number {
  const [width = 16, height = 9] = shape.split(":").map(Number);
  return width / height;
}

export function aspectRatioOf(options: {
  model: VideoModel;
  hasFrames: boolean;
  width?: number;
  height?: number;
}): string | undefined {
  const { model, hasFrames, width = 16, height = 9 } = options;
  const [first, ...shapes] = model.aspectRatios;
  if (first === undefined || (hasFrames && !model.aspectRatioWithFrames)) {
    return undefined;
  }
  const ratio = Math.log(width / height);
  const distance = (shape: string) =>
    Math.abs(Math.log(ratioOf(shape)) - ratio);
  return shapes.reduce(
    (...[nearest, candidate]) =>
      distance(candidate) < distance(nearest) ? candidate : nearest,
    first,
  );
}

export function supportedDuration(options: {
  model: VideoModel;
  resolution: string;
}) {
  const { model, resolution } = options;
  const limit = model.durationLimitAtResolution;
  return {
    ...model.duration,
    maximum:
      limit?.resolution === resolution ? limit.maximum : model.duration.maximum,
  };
}

export function referenceLimit(options: {
  model: VideoModel;
  resolution: string;
}): number {
  const { model, resolution } = options;
  const limit = model.referenceLimitAtResolution;
  return limit?.resolution === resolution
    ? limit.maximum
    : (model.maximumReferences ?? 0);
}
