// Ported from components/ui/controls.test.tsx (PanControl).
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { formatPan, parsePan } from "./format.js";
import PanControl from "./pan-control.svelte";

/** Lays the track out as 200px wide at the page origin. */
const layOutTrack = () => {
  const track = document.querySelector<HTMLElement>(
    "[data-slot='pan-control-track']"
  );
  if (!track) {
    throw new Error("No track.");
  }
  track.getBoundingClientRect = () => new DOMRect(0, 0, 200, 4);
  return track;
};

describe("PanControl", () => {
  it("formats pan positions", () => {
    expect(formatPan(0)).toBe("C");
    expect(formatPan(-0.3)).toBe("L30");
    expect(formatPan(1)).toBe("R100");
    expect(parsePan("L30")).toBe(-0.3);
    expect(parsePan("r15")).toBe(0.15);
    expect(parsePan("C")).toBe(0);
    expect(parsePan("-50")).toBe(-0.5);
    expect(parsePan("left")).toBeNull();
  });

  it("describes its value", () => {
    render(PanControl, { defaultValue: 0.25 });
    expect(screen.getByRole("slider", { name: "Pan" })).toHaveAttribute(
      "aria-valuetext",
      "25% right"
    );
  });

  // The slider's keyboard, pointer and ARIA come from Base UI upstream; bits-ui differs.
  it("is a slider from -1 to 1 that steps like Base UI's", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(PanControl, { onValueChange, onValueCommitted });
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuemin", "-1");
    expect(slider).toHaveAttribute("aria-valuemax", "1");
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    expect(slider).toHaveAttribute("tabindex", "0");
    await fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith(0.05);
    await fireEvent.keyDown(slider, { key: "ArrowRight" });
    await fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onValueChange).toHaveBeenLastCalledWith(0.15);
    expect(onValueCommitted).toHaveBeenLastCalledWith(0.15);
    await fireEvent.keyDown(slider, { key: "ArrowLeft", shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(-0.1);
    await fireEvent.keyDown(slider, { key: "PageDown" });
    expect(onValueChange).toHaveBeenLastCalledWith(-0.35);
    await fireEvent.keyDown(slider, { key: "Home" });
    expect(onValueChange).toHaveBeenLastCalledWith(-1);
    await fireEvent.keyDown(slider, { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    expect(slider).toHaveAttribute("aria-valuetext", "100% right");
  });

  it("returns to the centre on double-click", async () => {
    const onValueCommitted = vi.fn();
    render(PanControl, { defaultValue: -0.5, onValueCommitted });
    const slider = screen.getByRole("slider");
    await fireEvent.dblClick(slider);
    expect(slider).toHaveAttribute("aria-valuetext", "Center");
    expect(onValueCommitted).toHaveBeenCalledWith(0);
    expect(screen.getByRole("group")).toHaveAttribute("data-centered");
  });

  it("follows a drag along the track and snaps to the centre", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(PanControl, { defaultValue: -0.5, onValueChange, onValueCommitted });
    const track = layOutTrack();
    const group = screen.getByRole("group");
    // A press on the track jumps there: 150px of 200 is half right.
    await fireEvent.pointerDown(track, { button: 0, clientX: 150 });
    expect(onValueChange).toHaveBeenLastCalledWith(0.5);
    expect(group).toHaveAttribute("data-dragging");
    expect(screen.getByRole("slider")).toHaveAttribute("data-dragging");
    // Dragging near the centre lands on it.
    await fireEvent.pointerMove(document, { clientX: 104 });
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    await fireEvent.pointerMove(document, { clientX: 20 });
    expect(onValueChange).toHaveBeenLastCalledWith(-0.8);
    expect(onValueCommitted).not.toHaveBeenCalled();
    await fireEvent.pointerUp(document, { clientX: 20 });
    expect(onValueCommitted).toHaveBeenCalledWith(-0.8);
    expect(group).not.toHaveAttribute("data-dragging");
  });

  it("keeps the thumb where it is grabbed", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(PanControl, { defaultValue: 0.5, onValueChange, onValueCommitted });
    layOutTrack();
    const slider = screen.getByRole("slider");
    // Grabbed 4px right of its centre at 150px: nothing moves.
    await fireEvent.pointerDown(slider, { button: 0, clientX: 154 });
    expect(onValueChange).not.toHaveBeenCalled();
    await fireEvent.pointerMove(document, { clientX: 174 });
    expect(onValueChange).toHaveBeenLastCalledWith(0.7);
    await fireEvent.pointerUp(document, { clientX: 174 });
    expect(onValueCommitted).toHaveBeenCalledWith(0.7);
  });

  it("ignores the pointer and the keyboard when disabled", async () => {
    const onValueChange = vi.fn();
    render(PanControl, { disabled: true, onValueChange });
    const track = layOutTrack();
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("group")).toHaveAttribute("data-disabled");
    await fireEvent.pointerDown(track, { button: 0, clientX: 150 });
    await fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
