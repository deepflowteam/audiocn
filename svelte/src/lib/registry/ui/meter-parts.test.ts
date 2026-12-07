// Ported from components/ui/meter-parts.test.tsx (the BarVisualizer cases live in bar-visualizer/bar-visualizer.test.ts).
import { fireEvent, render, screen } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
import type { MeterFrame } from "$lib/registry/lib/audio/types.js";
import { advance, useFakeFrames } from "../../../test/fake-frames.js";

import ClipIndicator from "./clip-indicator/clip-indicator.svelte";
import DbReadout from "./db-readout/db-readout.svelte";
import { thinDbScaleLabels } from "./db-scale/index.js";
import DbScale from "./db-scale/db-scale.svelte";

beforeEach(() => {
  useFakeFrames();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Places each label along the scale, as layout would. */
const placeLabels = (
  scale: HTMLElement,
  spans: Record<string, [number, number]>
) => {
  for (const tick of scale.querySelectorAll<HTMLElement>(
    '[data-slot="db-scale-tick"]'
  )) {
    const [left, right] = spans[tick.dataset.value ?? ""] ?? [0, 0];
    const label = tick.querySelector<HTMLElement>(
      '[data-slot="db-scale-label"]'
    );
    if (label) {
      label.getBoundingClientRect = () =>
        DOMRect.fromRect({ height: 10, width: right - left, x: left, y: 0 });
    }
  }
};

describe("DbScale", () => {
  it("renders common ticks inside the range", () => {
    const { container } = render(DbScale, { maxDb: 0, minDb: -24 });
    const labels = [
      ...container.querySelectorAll('[data-slot="db-scale-label"]'),
    ].map((label) => label.textContent?.trim());
    expect(labels).toEqual(["0", "−6", "−12", "−18", "−24"]);
  });

  it("hides labels that would touch 0 dB or the ends", () => {
    const { container } = render(DbScale, { ticks: [0, -6, -12, -54, -60] });
    const scale = container.querySelector<HTMLElement>(
      '[data-slot="db-scale"]'
    );
    if (!scale) {
      throw new Error("No scale rendered.");
    }
    placeLabels(scale, {
      "-12": [70, 80],
      "-54": [8, 18],
      "-6": [92, 102],
      "-60": [0, 10],
      "0": [100, 110],
    });
    thinDbScaleLabels(scale);
    const hidden = [
      ...scale.querySelectorAll('[data-slot="db-scale-label"][data-hidden]'),
    ].map((label) => label.textContent?.trim());
    expect(hidden).toEqual(["−6", "−54"]);
  });

  it("renders custom ticks", () => {
    const { container } = render(DbScale, { ticks: [-3, -9] });
    expect(
      container.querySelectorAll('[data-slot="db-scale-tick"]')
    ).toHaveLength(2);
  });
});

describe("DbReadout", () => {
  it("formats a declarative value", () => {
    render(DbReadout, { value: -6 });
    expect(screen.getByText("−6.0 dB")).toBeInTheDocument();
  });

  it("updates from a source at its interval", () => {
    const emitter = createFrameEmitter<MeterFrame>();
    const { container } = render(DbReadout, { source: emitter });
    flushSync();
    const readout = container.querySelector('[data-slot="db-readout"]');
    expect(readout).toHaveTextContent("−∞ dB");
    emitter.emit({ channels: [{ peakDb: -12.34 }] });
    advance(260);
    expect(readout).toHaveTextContent("−12.3 dB");
    expect(readout).toHaveAttribute("data-zone", "warn");
  });

  it("shows the value again when its source goes away", async () => {
    const emitter = createFrameEmitter<MeterFrame>();
    const { container, rerender } = render(DbReadout, { source: emitter });
    flushSync();
    emitter.emit({ channels: [{ peakDb: -12.34 }] });
    advance(260);
    await rerender({ source: undefined, value: Number.NEGATIVE_INFINITY });
    const readout = container.querySelector('[data-slot="db-readout"]');
    expect(readout).toHaveTextContent("−∞ dB");
    expect(readout).toHaveAttribute("data-zone", "ok");
    expect(readout).toHaveAttribute("data-silent");
  });

  it("shows the live level again when a source comes back", async () => {
    const emitter = createFrameEmitter<MeterFrame>();
    const { container, rerender } = render(DbReadout, { source: emitter });
    flushSync();
    emitter.emit({ channels: [{ peakDb: -12.34 }] });
    advance(260);
    await rerender({ source: undefined, value: Number.NEGATIVE_INFINITY });
    await rerender({ source: emitter, value: undefined });
    emitter.emit({ channels: [{ peakDb: -12.34 }] });
    advance(260);
    const readout = container.querySelector('[data-slot="db-readout"]');
    expect(readout).toHaveTextContent("−12.3 dB");
    expect(readout).toHaveAttribute("data-zone", "warn");
  });
});

describe("ClipIndicator", () => {
  it("lights up on a clip, counts it and resets on click", async () => {
    const { component } = render(ClipIndicator, { showCount: true });
    const button = screen.getByRole("button");
    expect(button).not.toHaveAttribute("data-clipping");

    component.report(0);
    advance(10);
    expect(button).toHaveAttribute("data-clipping");
    expect(button).toHaveTextContent("1");

    await fireEvent.click(button);
    expect(button).not.toHaveAttribute("data-clipping");
    expect(button).toHaveTextContent("0");
  });

  it("turns off after the hold time", () => {
    const { component } = render(ClipIndicator, { holdMs: 500 });
    component.report(-0.5);
    advance(10);
    expect(screen.getByRole("button")).toHaveAttribute("data-clipping");
    advance(600);
    expect(screen.getByRole("button")).not.toHaveAttribute("data-clipping");
  });

  it("follows the controlled prop", () => {
    render(ClipIndicator, { clipping: true });
    expect(screen.getByRole("button")).toHaveAttribute("data-clipping");
  });
});
