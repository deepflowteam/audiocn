import { clamp } from "$lib/registry/lib/audio/decibels.js";
import type { SpectrumContextValue } from "./context.js";

export const COLOR_REFRESH_FRAMES = 30;
export const PEAK_RELEASE_PER_FRAME = 0.985;
/** The frame length PEAK_RELEASE_PER_FRAME is tuned for. */
export const FRAME_MS = 1000 / 60;
export const REDUCED_MOTION_INTERVAL_MS = 250;
export const LEVEL_TICK_DB = 12;
export const DEFAULT_FREQUENCY_TICKS = [100, 1000, 10_000];

export interface Size {
  width: number;
  height: number;
  ratio: number;
}

export interface Colors {
  grid: string;
  line: string;
  peak: string;
}

export const readColors = (canvas: HTMLCanvasElement): Colors => {
  const style = getComputedStyle(canvas);
  return {
    grid: style.getPropertyValue("--spectrum-grid").trim() || style.color,
    line: style.getPropertyValue("--spectrum").trim() || style.color,
    peak: style.getPropertyValue("--spectrum-peak").trim() || style.color,
  };
};

export const drawGrid = (
  context: CanvasRenderingContext2D,
  size: Size,
  settings: Pick<
    SpectrumContextValue,
    "frequencyTaper" | "maxDb" | "maxHz" | "minDb" | "minHz"
  >,
  color: string
) => {
  const { frequencyTaper, maxDb, maxHz, minDb, minHz } = settings;
  const span = maxDb - minDb;
  context.strokeStyle = color;
  context.lineWidth = 1;
  context.beginPath();
  for (const db of [maxDb, maxDb - span / 3, maxDb - (span * 2) / 3]) {
    const y = Math.round((1 - (db - minDb) / span) * size.height) + 0.5;
    context.moveTo(0, y);
    context.lineTo(size.width, y);
  }
  for (const hz of DEFAULT_FREQUENCY_TICKS) {
    if (hz > minHz && hz < maxHz) {
      const x = Math.round(frequencyTaper.toPosition(hz) * size.width) + 0.5;
      context.moveTo(x, 0);
      context.lineTo(x, size.height);
    }
  }
  context.stroke();
};

export const drawBars = (
  context: CanvasRenderingContext2D,
  size: Size,
  bands: Float32Array
) => {
  const slot = size.width / bands.length;
  const gap = Math.min(2, slot * 0.25);
  for (const [index, band] of bands.entries()) {
    const barHeight = clamp(band, 0, 1) * size.height;
    context.fillRect(
      index * slot + gap / 2,
      size.height - barHeight,
      Math.max(1, slot - gap),
      barHeight
    );
  }
};

export const drawCurve = (
  context: CanvasRenderingContext2D,
  size: Size,
  bands: Float32Array,
  filled: boolean
) => {
  const slot = size.width / bands.length;
  context.lineWidth = 1.5;
  context.lineJoin = "round";
  context.beginPath();
  for (const [index, band] of bands.entries()) {
    const x = (index + 0.5) * slot;
    const y = size.height - clamp(band, 0, 1) * size.height;
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  if (filled) {
    context.lineTo((bands.length - 0.5) * slot, size.height);
    context.lineTo(0.5 * slot, size.height);
    context.closePath();
    context.globalAlpha = 0.3;
    context.fill();
    context.globalAlpha = 1;
  }
  context.stroke();
};

/** Draws held peaks and reports whether any are still falling. */
export const drawPeaks = (
  context: CanvasRenderingContext2D,
  size: Size,
  bands: Float32Array,
  peaks: Float32Array,
  release: number
) => {
  const slot = size.width / bands.length;
  let falling = false;
  for (const [index, band] of bands.entries()) {
    const level = clamp(band, 0, 1);
    const held = Math.max(level, (peaks[index] ?? 0) * release);
    peaks[index] = held;
    if (held > level + 0.001) {
      falling = true;
    }
    context.fillRect(
      index * slot,
      size.height - held * size.height - 1,
      Math.max(1, slot - 1),
      2
    );
  }
  return falling;
};
