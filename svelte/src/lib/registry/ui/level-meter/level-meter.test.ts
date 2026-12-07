// Ported from components/ui/level-meter.test.tsx.
import { render, screen } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
import type { MeterFrame } from "$lib/registry/lib/audio/types.js";
import { advance, useFakeFrames } from "../../../../test/fake-frames.js";

import ProbeHost from "./__tests__/probe-host.svelte";
import LevelMeter from "./level-meter.svelte";

const channelElement = (index = 0) =>
  document.querySelector<HTMLElement>(
    `[data-slot="level-meter-channel"][data-index="${index}"]`
  );

const levelOf = (index = 0) =>
  Number(channelElement(index)?.style.getPropertyValue("--meter-level"));

describe("LevelMeter", () => {
  beforeEach(() => {
    useFakeFrames();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders a labelled meter with its range", () => {
    render(LevelMeter, { "aria-label": "Mic", peakDb: -12 });
    const meter = screen.getByRole("meter", { name: "Mic" });
    expect(meter).toHaveAttribute("aria-valuemin", "-60");
    expect(meter).toHaveAttribute("aria-valuemax", "0");
  });

  it("paints declarative values and reports them to assistive technology", () => {
    render(LevelMeter, { "aria-label": "Mic", peakDb: -6 });
    advance(400);
    expect(levelOf()).toBeCloseTo(0.9, 2);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "-6.0");
    expect(channelElement()).toHaveAttribute("data-zone", "clip");
  });

  it("follows a frame source", () => {
    const emitter = createFrameEmitter<MeterFrame>();
    render(LevelMeter, { "aria-label": "Mic", source: emitter });
    flushSync();
    emitter.emit({ channels: [{ peakDb: -30 }] });
    advance(400);
    expect(levelOf()).toBeCloseTo(0.5, 2);
  });

  it("adds tracks for every channel in the frames", () => {
    const emitter = createFrameEmitter<MeterFrame>();
    render(LevelMeter, { "aria-label": "Program", source: emitter });
    advance(20);
    emitter.emit({ channels: [{ peakDb: -12 }, { peakDb: -24 }] });
    advance(400);
    expect(channelElement(1)).not.toBeNull();
    expect(levelOf(1)).toBeCloseTo(0.6, 2);
  });

  it("paints through its exported actions", () => {
    const { component } = render(LevelMeter, { "aria-label": "Mic" });
    component.paint({ channels: [{ peakDb: -18 }] });
    advance(400);
    expect(levelOf()).toBeCloseTo(0.7, 2);
  });

  it("marks clipping on the root", () => {
    render(LevelMeter, { "aria-label": "Mic", peakDb: 0 });
    advance(100);
    expect(screen.getByRole("meter")).toHaveAttribute("data-clipping");
  });

  it("shares its scale, zones and channel count with parts built on it", () => {
    const seen: string[] = [];
    render(ProbeHost, { seen });
    flushSync();
    expect(seen.at(-1)).toBe("-60..0 0.5 1 2");
  });

  it("uses the orientation it is given", () => {
    render(LevelMeter, {
      "aria-label": "Mic",
      orientation: "vertical",
      peakDb: -6,
    });
    expect(screen.getByRole("meter")).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
  });
});
