// Ported from the BarVisualizer cases of components/ui/meter-parts.test.tsx,
// visualizers-effects.test.tsx and settled-painters.test.tsx.
import { render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
import type { VisualFrame } from "$lib/registry/lib/audio/types.js";
import { advance, useFakeFrames } from "../../../../test/fake-frames.js";

import BarVisualizer from "./bar-visualizer.svelte";

// A big drop settles well inside this.
const SETTLE_MS = 10_000;

const barLevel = (index = 0) =>
  Number(
    document
      .querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.style.getPropertyValue("--bar-level")
  );

const visualFrame = (level: number): VisualFrame => ({
  bands: Float32Array.from([level, level, level]),
  history: Float32Array.from([level, level, level]),
  historyLength: 3,
  historyStart: 0,
  peakDb: -12,
});

beforeEach(() => {
  useFakeFrames();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("BarVisualizer", () => {
  it("renders the requested number of bars", () => {
    const { container } = render(BarVisualizer, { barCount: 7 });
    expect(
      container.querySelectorAll('[data-slot="bar-visualizer-bar"]')
    ).toHaveLength(7);
  });

  it("paints declarative levels", () => {
    const { container } = render(BarVisualizer, {
      barCount: 2,
      levels: [0.5, 1],
      minLevel: 0,
    });
    advance(100);
    const bars = container.querySelectorAll<HTMLElement>(
      '[data-slot="bar-visualizer-bar"]'
    );
    expect(bars[0]?.style.getPropertyValue("--bar-level")).toBe("0.5000");
    expect(bars[1]?.style.getPropertyValue("--bar-level")).toBe("1.0000");
  });

  it("paints through its exported actions", () => {
    const { component } = render(BarVisualizer, { barCount: 2, minLevel: 0 });
    component.paint([0.5, 1]);
    advance(100);
    expect(barLevel(1)).toBeCloseTo(1, 3);
  });

  it("bars fall when levels go away, and data-active follows", () => {
    const { container, rerender } = render(BarVisualizer, {
      "aria-label": "Bands",
      barCount: 5,
      levels: [1, 1, 1, 1, 1],
    });
    advance(500);
    const root = container.querySelector("[data-slot='bar-visualizer']");
    expect(barLevel(2)).toBeGreaterThan(0.8);
    expect(root).toHaveAttribute("data-active");

    rerender({ levels: undefined });
    advance(3000);
    expect(barLevel(2)).toBeLessThan(0.3);
    expect(root).not.toHaveAttribute("data-active");
  });
});

describe("BarVisualizer requests no frames once settled", () => {
  it("static bars settle, and new levels wake them", () => {
    const { rerender } = render(BarVisualizer, {
      barCount: 3,
      levels: [0.6, 0.6, 0.6],
    });
    advance(100);
    expect(barLevel()).toBeCloseTo(0.6, 3);
    expect(vi.getTimerCount()).toBe(0);

    rerender({ levels: [0.1, 0.1, 0.1] });
    advance(50);
    expect(barLevel()).toBeGreaterThan(0.1);
    advance(SETTLE_MS);
    expect(barLevel()).toBeCloseTo(0.1, 2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("an idle animation keeps running", () => {
    render(BarVisualizer, { barCount: 3, idle: "pulse" });
    advance(SETTLE_MS);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
  });

  it("a source frame wakes sleeping bars", () => {
    const source = createFrameEmitter<VisualFrame>();
    render(BarVisualizer, { barCount: 3, source });
    advance(200);
    expect(vi.getTimerCount()).toBe(0);

    source.emit(visualFrame(0.7));
    advance(100);
    expect(barLevel()).toBeCloseTo(0.7, 2);
    expect(vi.getTimerCount()).toBe(0);
  });
});
