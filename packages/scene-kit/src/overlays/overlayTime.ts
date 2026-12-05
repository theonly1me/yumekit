import { useSceneContext, useSeconds } from "@yumekit/scene";

export interface OverlayWindow {
  at: number;
  until?: number | undefined;
}

export function useOverlayTime(): { seconds: number; unit: number } {
  const seconds = useSeconds();
  const { unit } = useSceneContext();
  return { seconds, unit };
}

export function isShown(options: OverlayWindow & { seconds: number }): boolean {
  return (
    options.seconds >= options.at &&
    (options.until === undefined || options.seconds < options.until)
  );
}

export function progressOf(options: {
  seconds: number;
  at: number;
  lengthSeconds: number;
}): number {
  if (options.lengthSeconds <= 0) return options.seconds >= options.at ? 1 : 0;
  return Math.min(
    1,
    Math.max(0, (options.seconds - options.at) / options.lengthSeconds),
  );
}

export function easeOutCubic(progress: number): number {
  return 1 - Math.pow(1 - progress, 3);
}

export function easeInOutCubic(progress: number): number {
  return progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

const overshoot = 1.7;

export function popOf(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  const shifted = progress - 1;
  return (
    1 +
    (overshoot + 1) * Math.pow(shifted, 3) +
    overshoot * Math.pow(shifted, 2)
  );
}

export function percentOf(share: number): string {
  return `${String(share * 100)}%`;
}
