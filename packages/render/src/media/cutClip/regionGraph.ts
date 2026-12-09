export interface HiddenRegion {
  x: number;
  y: number;
  width: number;
  height: number;
  mode: "blur" | "black";
  startSeconds?: number;
  endSeconds?: number;
}

function enableOf(region: HiddenRegion): string {
  const { startSeconds, endSeconds } = region;
  if (startSeconds === undefined && endSeconds === undefined) return "";
  if (endSeconds === undefined) {
    return `:enable='gte(t,${String(startSeconds)})'`;
  }
  if (startSeconds === undefined) {
    return `:enable='lte(t,${String(endSeconds)})'`;
  }
  return `:enable='between(t,${String(startSeconds)},${String(endSeconds)})'`;
}

function blockPixelsOf(region: HiddenRegion): number {
  return Math.max(4, Math.round(Math.min(region.width, region.height) / 4));
}

function regionFiltersOf(options: {
  region: HiddenRegion;
  index: number;
}): string[] {
  const { region, index } = options;
  const from = `[v${String(index)}]`;
  const to = `[v${String(index + 1)}]`;
  const { x, y, width, height } = region;
  const box = `x=${String(x)}:y=${String(y)}:w=${String(width)}:h=${String(height)}`;
  if (region.mode === "black") {
    return [`${from}drawbox=${box}:color=black:t=fill${enableOf(region)}${to}`];
  }
  const block = blockPixelsOf(region);
  const small = `${String(Math.max(1, Math.ceil(width / block)))}:${String(Math.max(1, Math.ceil(height / block)))}`;
  const base = `[base${String(index)}]`;
  const copy = `[copy${String(index)}]`;
  const hidden = `[hidden${String(index)}]`;
  return [
    `${from}split${base}${copy}`,
    `${copy}crop=${String(width)}:${String(height)}:${String(x)}:${String(y)},scale=${small}:flags=area,scale=${String(width)}:${String(height)}:flags=neighbor,gblur=sigma=${String(block)}${hidden}`,
    `${base}${hidden}overlay=${String(x)}:${String(y)}${enableOf(region)}${to}`,
  ];
}

export function regionGraphOf(options: {
  regions: HiddenRegion[];
  firstFilters: string[];
  lastFilters: string[];
}): string {
  const { regions } = options;
  return [
    `[0:v]${options.firstFilters.join(",")}[v0]`,
    ...regions.flatMap((...[region, index]) =>
      regionFiltersOf({ region, index }),
    ),
    `[v${String(regions.length)}]${options.lastFilters.join(",")}[out]`,
  ].join(";");
}
