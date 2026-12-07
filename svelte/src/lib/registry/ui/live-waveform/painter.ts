import { resampleLevels } from "$lib/registry/lib/audio/bands.js";
import { clamp } from "$lib/registry/lib/audio/decibels.js";
import type { VisualFrame } from "$lib/registry/lib/audio/types.js";

export const COLOR_REFRESH_FRAMES = 30;
export const REDUCED_MOTION_INTERVAL_MS = 250;
const IDLE_ALPHA = 0.35;

/**
 * Calls `onChange` when the page theme may have changed the canvas colour: a
 * class, style or data-theme change on the root element, or the system colour
 * scheme. A sleeping painter would otherwise keep the old colour.
 */
export const observeTheme = (onChange: () => void) => {
  const stops: (() => void)[] = [];
  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, {
      attributeFilter: ["class", "style", "data-theme"],
      attributes: true,
    });
    stops.push(() => {
      observer.disconnect();
    });
  }
  if (typeof window.matchMedia === "function") {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", onChange);
    stops.push(() => {
      media.removeEventListener("change", onChange);
    });
  }
  return () => {
    for (const stop of stops) {
      stop();
    }
  };
};

export interface Size {
  width: number;
  height: number;
  ratio: number;
}

export interface DrawOptions {
  mode: "scrolling" | "static";
  variant: "bars" | "line" | "mirror";
  barWidth: number;
  barGap: number;
  barRadius: number;
  minBarHeight: number;
  lineWidth: number;
  fadeEdges: boolean;
  fadeWidth: number;
  active: boolean;
  sensitivity: number;
}

const drawBar = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  if (typeof context.roundRect === "function") {
    context.beginPath();
    context.roundRect(
      x,
      y,
      width,
      height,
      Math.min(radius, width / 2, height / 2)
    );
    context.fill();
  } else {
    context.fillRect(x, y, width, height);
  }
};

const historyLevels = (frame: VisualFrame, count: number) => {
  const available = Math.min(frame.historyLength, count);
  const size = frame.history.length;
  const includePrevious =
    available === size &&
    available < count &&
    frame.historyPreviousLevel !== undefined;
  const offset = includePrevious ? 1 : 0;
  const out = new Float32Array(available + offset);
  if (includePrevious) {
    out[0] = frame.historyPreviousLevel ?? 0;
  }
  const first = frame.historyStart + frame.historyLength - available;
  for (let index = 0; index < available; index += 1) {
    out[index + offset] = frame.history[(first + index) % size] ?? 0;
  }
  return out;
};

const levelsFor = (
  frame: VisualFrame,
  count: number,
  options: DrawOptions
): Float32Array => {
  if (options.mode === "scrolling") {
    return historyLevels(frame, count + 1);
  }
  if (options.variant !== "mirror") {
    return resampleLevels(
      frame.bands,
      0,
      frame.bands.length,
      new Float32Array(count)
    );
  }
  const half = resampleLevels(
    frame.bands,
    0,
    frame.bands.length,
    new Float32Array(Math.ceil(count / 2))
  );
  const out = new Float32Array(count);
  const center = (count - 1) / 2;
  for (let index = 0; index < count; index += 1) {
    out[index] =
      half[Math.min(half.length - 1, Math.floor(Math.abs(index - center)))] ??
      0;
  }
  return out;
};

export const drawIdle = (
  context: CanvasRenderingContext2D,
  size: Size,
  options: DrawOptions
) => {
  const step = (options.barWidth + options.barGap) * 2;
  const y = size.height / 2 - 0.5;
  context.globalAlpha = IDLE_ALPHA;
  for (let x = 0; x < size.width; x += step) {
    context.fillRect(x, y, options.barWidth, 1);
  }
  context.globalAlpha = 1;
};

export const drawLine = (
  context: CanvasRenderingContext2D,
  size: Size,
  frame: VisualFrame,
  options: DrawOptions,
  scrollProgress: number
) => {
  const middle = size.height / 2;
  context.lineWidth = options.lineWidth;
  context.lineJoin = "round";
  context.beginPath();

  if (
    options.mode === "static" &&
    frame.timeDomain &&
    frame.timeDomain.length > 1
  ) {
    const samples = frame.timeDomain;
    for (let index = 0; index < samples.length; index += 1) {
      const x = (index / (samples.length - 1)) * size.width;
      const value = clamp((samples[index] ?? 0) * options.sensitivity, -1, 1);
      const y = middle - value * (middle - options.lineWidth);
      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
    context.stroke();
    return;
  }

  const count = Math.max(
    2,
    Math.floor(size.width / (options.barWidth + options.barGap))
  );
  const levels = levelsFor(frame, count, { ...options, variant: "bars" });
  const offset = count - levels.length + 1 - scrollProgress;
  for (let index = 0; index < levels.length; index += 1) {
    const x = ((offset + index) / (count - 1)) * size.width;
    const value = clamp((levels[index] ?? 0) * options.sensitivity, 0, 1);
    const y = middle - value * (middle - options.lineWidth);
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  for (let index = levels.length - 1; index >= 0; index -= 1) {
    const x = ((offset + index) / (count - 1)) * size.width;
    const value = clamp((levels[index] ?? 0) * options.sensitivity, 0, 1);
    context.lineTo(x, middle + value * (middle - options.lineWidth));
  }
  context.closePath();
  context.globalAlpha = 0.25;
  context.fill();
  context.globalAlpha = 1;
  context.stroke();
};

const drawLevelBar = (
  context: CanvasRenderingContext2D,
  size: Size,
  options: DrawOptions,
  x: number,
  level: number
) => {
  const value = clamp(level * options.sensitivity, 0, 1);
  const height = Math.max(options.minBarHeight, value * size.height);
  const y = (size.height - height) / 2;
  context.globalAlpha = 0.4 + 0.6 * value;
  drawBar(context, x, y, options.barWidth, height, options.barRadius);
};

const drawScrollingMirror = (
  context: CanvasRenderingContext2D,
  size: Size,
  frame: VisualFrame,
  options: DrawOptions,
  scrollProgress: number,
  count: number
) => {
  const levels = historyLevels(frame, Math.ceil(count / 2) + 1);
  const center = (size.width - options.barWidth) / 2;
  const pitch = options.barWidth + options.barGap;
  context.save();
  context.beginPath();
  context.rect(0, 0, center, size.height);
  context.rect(center + options.barWidth, 0, center, size.height);
  context.clip();
  for (let age = levels.length - 1; age > 0; age -= 1) {
    const value = levels[levels.length - 1 - age] ?? 0;
    const distance = (age - 1 + scrollProgress) * pitch;
    drawLevelBar(context, size, options, center - distance, value);
    drawLevelBar(context, size, options, center + distance, value);
  }
  context.restore();
  if (levels.length > 0) {
    const newest = levels.at(-1) ?? 0;
    const previous = levels.at(-2) ?? newest;
    drawLevelBar(
      context,
      size,
      options,
      center,
      previous + (newest - previous) * scrollProgress
    );
  }
};

export const drawBars = (
  context: CanvasRenderingContext2D,
  size: Size,
  frame: VisualFrame,
  options: DrawOptions,
  scrollProgress: number
) => {
  const pitch = options.barWidth + options.barGap;
  const count = Math.max(1, Math.floor((size.width + options.barGap) / pitch));
  if (options.mode === "scrolling" && options.variant === "mirror") {
    drawScrollingMirror(context, size, frame, options, scrollProgress, count);
  } else {
    const levels = levelsFor(frame, count, options);
    const offset = count - levels.length + 1 - scrollProgress;
    const used = count * pitch - options.barGap;
    const left = (size.width - used) / 2;
    for (let index = 0; index < levels.length; index += 1) {
      const x = left + (offset + index) * pitch;
      drawLevelBar(context, size, options, x, levels[index] ?? 0);
    }
  }
  context.globalAlpha = 1;
};

export const fade = (
  context: CanvasRenderingContext2D,
  size: Size,
  width: number
) => {
  const edge = Math.min(width, size.width / 2);
  context.globalCompositeOperation = "destination-out";
  const leftGradient = context.createLinearGradient(0, 0, edge, 0);
  leftGradient.addColorStop(0, "rgba(0, 0, 0, 1)");
  leftGradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = leftGradient;
  context.fillRect(0, 0, edge, size.height);
  const rightGradient = context.createLinearGradient(
    size.width - edge,
    0,
    size.width,
    0
  );
  rightGradient.addColorStop(0, "rgba(0, 0, 0, 0)");
  rightGradient.addColorStop(1, "rgba(0, 0, 0, 1)");
  context.fillStyle = rightGradient;
  context.fillRect(size.width - edge, 0, edge, size.height);
  context.globalCompositeOperation = "source-over";
};
