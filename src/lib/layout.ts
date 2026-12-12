export type Direction = "vertical" | "horizontal";
export type LayoutMode = "custom" | "carousel" | "profile-grid";
export type CarouselFormat = "portrait" | "tall" | "square" | "landscape";
export type FitMode = "cover" | "contain";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Panel extends Rect {
  index: number;
  row?: number;
  column?: number;
}

export interface Layout {
  mode: LayoutMode;
  direction: Direction;
  count: number;
  width: number;
  height: number;
  panels: Panel[];
  fitMode: FitMode;
}

export interface Composition {
  source: Rect;
  destination: Rect;
}

export interface LayoutOptions {
  mode: LayoutMode;
  direction: Direction;
  count: number;
  format: CarouselFormat;
  rows: number;
  fitMode: FitMode;
}

function assertDimensions(width: number, height: number, label: string): void {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new RangeError(`${label} dimensions must be positive finite numbers.`);
  }
}

function getCarouselDimensions(format: CarouselFormat): { width: number; height: number } {
  switch (format) {
    case "tall":
      return { width: 1080, height: 1440 };
    case "square":
      return { width: 1080, height: 1080 };
    case "landscape":
      return { width: 1080, height: 566 };
    default:
      return { width: 1080, height: 1350 };
  }
}

export function createLayout(sourceWidth: number, sourceHeight: number, options: LayoutOptions): Layout {
  assertDimensions(sourceWidth, sourceHeight, "Source");

  if (options.mode === "carousel") {
    if (!Number.isInteger(options.count) || options.count < 2 || options.count > 20) {
      throw new RangeError("Instagram carousel layouts require between 2 and 20 slides.");
    }

    const dimensions = getCarouselDimensions(options.format);
    return {
      mode: options.mode,
      direction: "vertical",
      count: options.count,
      width: dimensions.width * options.count,
      height: dimensions.height,
      fitMode: options.fitMode,
      panels: Array.from({ length: options.count }, (_, index) => ({
        index,
        x: index * dimensions.width,
        y: 0,
        width: dimensions.width,
        height: dimensions.height,
      })),
    };
  }

  if (options.mode === "profile-grid") {
    if (!Number.isInteger(options.rows) || options.rows < 1 || options.rows > 4) {
      throw new RangeError("Instagram profile grids support 1 to 4 rows.");
    }

    const count = options.rows * 3;
    return {
      mode: options.mode,
      direction: "vertical",
      count,
      width: 1080 * 3,
      height: 1440 * options.rows,
      fitMode: options.fitMode,
      panels: Array.from({ length: count }, (_, index) => {
        const visualIndex = count - 1 - index;
        const row = Math.floor(visualIndex / 3);
        const column = visualIndex % 3;
        return {
          index,
          row,
          column,
          x: column * 1080,
          y: row * 1440,
          width: 1080,
          height: 1440,
        };
      }),
    };
  }

  if (!Number.isInteger(options.count) || options.count < 2 || options.count > 50) {
    throw new RangeError("Custom layouts require between 2 and 50 pieces.");
  }

  const axisLength = options.direction === "vertical" ? sourceWidth : sourceHeight;
  if (options.count > axisLength) {
    throw new RangeError("The number of pieces cannot exceed the source pixels along the split direction.");
  }

  const baseSize = Math.floor(axisLength / options.count);
  const remainder = axisLength % options.count;
  let offset = 0;
  const panels = Array.from({ length: options.count }, (_, index) => {
    const size = baseSize + (index < remainder ? 1 : 0);
    const panel: Panel =
      options.direction === "vertical"
        ? { index, x: offset, y: 0, width: size, height: sourceHeight }
        : { index, x: 0, y: offset, width: sourceWidth, height: size };
    offset += size;
    return panel;
  });

  return {
    mode: options.mode,
    direction: options.direction,
    count: options.count,
    width: sourceWidth,
    height: sourceHeight,
    panels,
    fitMode: options.fitMode,
  };
}

export function getComposition(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  fitMode: FitMode,
): Composition {
  assertDimensions(sourceWidth, sourceHeight, "Source");
  assertDimensions(targetWidth, targetHeight, "Target");

  if (fitMode === "cover") {
    const targetRatio = targetWidth / targetHeight;
    const sourceRatio = sourceWidth / sourceHeight;
    if (sourceRatio > targetRatio) {
      const cropWidth = sourceHeight * targetRatio;
      return {
        source: { x: (sourceWidth - cropWidth) / 2, y: 0, width: cropWidth, height: sourceHeight },
        destination: { x: 0, y: 0, width: targetWidth, height: targetHeight },
      };
    }

    const cropHeight = sourceWidth / targetRatio;
    return {
      source: { x: 0, y: (sourceHeight - cropHeight) / 2, width: sourceWidth, height: cropHeight },
      destination: { x: 0, y: 0, width: targetWidth, height: targetHeight },
    };
  }

  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const destinationWidth = sourceWidth * scale;
  const destinationHeight = sourceHeight * scale;
  return {
    source: { x: 0, y: 0, width: sourceWidth, height: sourceHeight },
    destination: {
      x: (targetWidth - destinationWidth) / 2,
      y: (targetHeight - destinationHeight) / 2,
      width: destinationWidth,
      height: destinationHeight,
    },
  };
}
