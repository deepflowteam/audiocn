// Ported from the Spectrum case of components/ui/visualizers-effects.test.tsx.
import { render } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
import type { VisualFrame } from "$lib/registry/lib/audio/types.js";
import { advance, useFakeFrames } from "../../../../test/fake-frames.js";

import TwoCanvases from "./__tests__/two-canvases.svelte";
import Spectrum from "./spectrum.svelte";

const frameOf = (bands: number[]): VisualFrame => ({
  bands: Float32Array.from(bands),
  history: new Float32Array(1),
  historyLength: 0,
  historyStart: 0,
  peakDb: -12,
});

/** One recording 2D context per canvas, so canvases can be told apart. */
const stubCanvases = () => {
  const clears = new Map<HTMLCanvasElement, number>();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    function getContext(this: HTMLCanvasElement) {
      return {
        arc: vi.fn(),
        beginPath: vi.fn(),
        clearRect: () => {
          clears.set(this, (clears.get(this) ?? 0) + 1);
        },
        clip: vi.fn(),
        closePath: vi.fn(),
        createLinearGradient: () => ({ addColorStop: vi.fn() }),
        fill: vi.fn(),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        lineTo: vi.fn(),
        moveTo: vi.fn(),
        rect: vi.fn(),
        restore: vi.fn(),
        save: vi.fn(),
        setTransform: vi.fn(),
        stroke: vi.fn(),
      } as unknown as CanvasRenderingContext2D;
    } as unknown as HTMLCanvasElement["getContext"]
  );
  vi.spyOn(
    HTMLCanvasElement.prototype,
    "getBoundingClientRect"
  ).mockReturnValue(DOMRect.fromRect({ height: 80, width: 240 }));
  return clears;
};

describe("Spectrum", () => {
  beforeEach(() => {
    useFakeFrames();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("every canvas repaints on a new frame", () => {
    const clears = stubCanvases();
    const source = createFrameEmitter<VisualFrame>();
    const { container } = render(TwoCanvases, { source });
    advance(100);
    const canvases = [...container.querySelectorAll("canvas")];
    expect(canvases).toHaveLength(2);
    const before = canvases.map((canvas) => clears.get(canvas) ?? 0);
    source.emit(frameOf([0.5, 0.8, 0.3]));
    advance(50);
    for (const [index, canvas] of canvases.entries()) {
      expect(clears.get(canvas) ?? 0).toBeGreaterThan(before[index] ?? 0);
    }
  });

  it("renders the default axes and canvas", () => {
    stubCanvases();
    const { container, getByRole } = render(Spectrum, {
      maxDb: 0,
      minDb: -60,
    });
    expect(getByRole("img", { name: "Frequency spectrum" })).toHaveAttribute(
      "data-variant",
      "bars"
    );
    const levels = [
      ...container.querySelectorAll("[data-slot='spectrum-level-axis'] > span"),
    ].map((label) => label.textContent?.trim());
    expect(levels).toEqual(["0", "-12", "-24", "-36", "-48", "-60"]);
    const frequencies = [
      ...container.querySelectorAll(
        "[data-slot='spectrum-frequency-axis'] > span"
      ),
    ].map((label) => label.textContent?.trim());
    expect(frequencies).toEqual(["100", "1k", "10k"]);
    expect(
      container.querySelectorAll("[data-slot='spectrum-canvas']")
    ).toHaveLength(1);
  });
});
