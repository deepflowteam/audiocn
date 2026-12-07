// Ported from the Waveform cases in components/ui/mixer-and-media.test.tsx and
// components/ui/visualizers-effects.test.tsx.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFakeFrames } from "../../../../test/fake-frames.js";

import HoverHost from "./__tests__/hover-host.svelte";
import RegionHost from "./__tests__/region-host.svelte";
import Waveform from "./waveform.svelte";

/** jsdom has no 2D context: a recording stand-in, as upstream's tests use. */
const stubCanvas = () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () =>
      ({
        beginPath: vi.fn(),
        clearRect: vi.fn(),
        clip: vi.fn(),
        closePath: vi.fn(),
        fill: vi.fn(),
        fillRect: vi.fn(),
        lineTo: vi.fn(),
        moveTo: vi.fn(),
        rect: vi.fn(),
        restore: vi.fn(),
        save: vi.fn(),
        setTransform: vi.fn(),
      }) as unknown as CanvasRenderingContext2D
  );
};

describe("Waveform", () => {
  beforeEach(() => {
    useFakeFrames();
    stubCanvas();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("seeks with the keyboard", async () => {
    const onSeekCommitted = vi.fn();
    render(Waveform, {
      "aria-label": "Clip",
      defaultCurrentTime: 10,
      duration: 60,
      onSeekCommitted,
      peaks: [0.2, 0.5, 1],
    });
    const slider = screen.getByRole("slider", { name: "Clip" });
    expect(slider).toHaveAttribute("aria-valuetext", "0:10 of 1:00");
    await fireEvent.keyDown(slider, { key: "ArrowRight", shiftKey: true });
    expect(onSeekCommitted).toHaveBeenCalledWith(25);
    await fireEvent.keyDown(slider, { key: "End" });
    expect(onSeekCommitted).toHaveBeenLastCalledWith(60);
  });

  it("is not a slider when display only", () => {
    render(Waveform, { duration: 10, interactive: false, peaks: [1] });
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("leaving clears the hover line even while seeking is off", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ height: 80, width: 200 })
    );
    const { container, rerender } = render(HoverHost, { loading: false });
    const root = container.querySelector<HTMLElement>("[data-slot='waveform']");
    const hoverLine = () =>
      container.querySelector("[data-slot='waveform-hover']");

    await fireEvent.pointerMove(root as HTMLElement, { clientX: 100 });
    expect(hoverLine()).not.toBeNull();
    // A new track starts loading under the pointer: seeking turns off.
    await rerender({ loading: true });
    expect(hoverLine()).toBeNull();
    await fireEvent.pointerLeave(root as HTMLElement);
    await rerender({ loading: false });
    expect(hoverLine()).toBeNull();
  });

  it("nudges a region edge with the arrow keys", async () => {
    const onValueChange = vi.fn();
    render(RegionHost, { onValueChange });
    const start = screen.getByRole("slider", { name: "Region start" });
    await fireEvent.keyDown(start, { key: "ArrowRight", shiftKey: true });
    expect(onValueChange).toHaveBeenCalledWith({ end: 22, start: 10 });
  });
});
