import { availableParallelism } from "node:os";

const mostVideoPages = 4;
const coresForEachPage = 3;
const framesForEachPage = 90;

export function videoPageCountOf(frameCount: number): number {
  return Math.max(
    1,
    Math.min(
      mostVideoPages,
      Math.floor(availableParallelism() / coresForEachPage),
      Math.ceil(frameCount / framesForEachPage),
    ),
  );
}
