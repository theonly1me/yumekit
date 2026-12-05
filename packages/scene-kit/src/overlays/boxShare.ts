export interface PixelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function boxShareOf(options: {
  box: PixelBox;
  widthPixels: number;
  heightPixels: number;
  paddingPixels?: number;
}): PixelBox {
  const padding = options.paddingPixels ?? 0;
  return {
    x: (options.box.x - padding) / options.widthPixels,
    y: (options.box.y - padding) / options.heightPixels,
    width: (options.box.width + padding * 2) / options.widthPixels,
    height: (options.box.height + padding * 2) / options.heightPixels,
  };
}
