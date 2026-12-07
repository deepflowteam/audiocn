import type {
  WaveLine,
  WaveLineMode,
} from "$lib/registry/lib/audio/wave-line.js";

export const DEFAULT_LINE_WIDTH = 2;
export const REDUCED_MOTION_INTERVAL_MS = 250;
export const COLOR_REFRESH_FRAMES = 30;
/** One point every this many pixels along the line. */
export const POINT_SPACING_PX = 3;
/** Width of the faded ends, in pixels. */
const FADE_PX = 24;

export type SmoothWaveformMode = WaveLineMode;

export interface Size {
  width: number;
  height: number;
  ratio: number;
}

export const drawLine = (
  context: CanvasRenderingContext2D,
  line: WaveLine,
  size: Size,
  lineWidth: number
) => {
  const middle = size.height / 2;
  const reach = Math.max(0, middle - lineWidth);
  context.lineWidth = lineWidth;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  for (let point = 0; point < line.count; point += 1) {
    const x = (point / (line.count - 1)) * size.width;
    const y = middle - (line.heights[point] ?? 0) * reach;
    if (point === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.stroke();
};

/** Cuts the ends away with a gradient, so the line fades in and out. */
export const fadeEnds = (context: CanvasRenderingContext2D, size: Size) => {
  const edge = Math.min(FADE_PX, size.width / 2);
  context.globalCompositeOperation = "destination-out";
  const left = context.createLinearGradient(0, 0, edge, 0);
  left.addColorStop(0, "rgba(0, 0, 0, 1)");
  left.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = left;
  context.fillRect(0, 0, edge, size.height);
  const right = context.createLinearGradient(
    size.width - edge,
    0,
    size.width,
    0
  );
  right.addColorStop(0, "rgba(0, 0, 0, 0)");
  right.addColorStop(1, "rgba(0, 0, 0, 1)");
  context.fillStyle = right;
  context.fillRect(size.width - edge, 0, edge, size.height);
  context.globalCompositeOperation = "source-over";
};
