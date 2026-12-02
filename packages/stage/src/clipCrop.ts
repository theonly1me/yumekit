import type { ClipCrop } from "@yumekit/project";
import type { SceneOutput } from "@yumekit/scene";

function centered(options: { center: number; zoom: number }): number {
  const edge = 0.5 / options.zoom;
  return Math.min(1 - edge, Math.max(edge, options.center));
}

export function cropTransformOf(options: {
  crop: ClipCrop;
  output: SceneOutput;
}): string {
  const { crop, output } = options;
  const { zoom } = crop;
  const shiftX =
    (0.5 - centered({ center: crop.centerX, zoom })) *
    output.widthPixels *
    zoom;
  const shiftY =
    (0.5 - centered({ center: crop.centerY, zoom })) *
    output.heightPixels *
    zoom;
  return `translate(${String(shiftX)}px, ${String(shiftY)}px) scale(${String(zoom)})`;
}
