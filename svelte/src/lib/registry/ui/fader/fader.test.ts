// Ported from components/ui/controls.test.tsx (Fader).
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import FaderHost from "./__tests__/fader-host.svelte";
import Fader from "./fader.svelte";

const faderInput = () => screen.getByRole("slider");

/** Lays the track out as 200px long at the page origin. */
const layOutTrack = (vertical = false) => {
  const track = document.querySelector<HTMLElement>(
    "[data-slot='fader-track']"
  );
  if (!track) {
    throw new Error("No track.");
  }
  track.getBoundingClientRect = () =>
    vertical ? new DOMRect(0, 0, 4, 200) : new DOMRect(0, 0, 200, 4);
  return track;
};

describe("Fader", () => {
  it("reports its value in dB to assistive technology", () => {
    render(Fader, { "aria-label": "Mic", defaultValue: -6 });
    expect(faderInput()).toHaveAttribute("aria-valuetext", "−6.0 dB");
    expect(faderInput()).toHaveAccessibleName("Mic");
  });

  it("steps by step, largeStep and fineStep", async () => {
    const onValueChange = vi.fn();
    render(Fader, { defaultValue: 0, onValueChange });
    await fireEvent.keyDown(faderInput(), { key: "ArrowDown" });
    expect(onValueChange).toHaveBeenLastCalledWith(-0.5, expect.anything());
    await fireEvent.keyDown(faderInput(), { key: "ArrowDown", shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(-6.5, expect.anything());
    await fireEvent.keyDown(faderInput(), { altKey: true, key: "ArrowUp" });
    expect(onValueChange).toHaveBeenLastCalledWith(-6.4, expect.anything());
  });

  it("jumps to the ends with Home and End, and to silence when allowed", async () => {
    const onValueChange = vi.fn();
    render(Fader, { defaultValue: 0, onValueChange, silenceAtMin: true });
    await fireEvent.keyDown(faderInput(), { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith(6, expect.anything());
    await fireEvent.keyDown(faderInput(), { key: "Home" });
    expect(onValueChange).toHaveBeenLastCalledWith(
      Number.NEGATIVE_INFINITY,
      expect.anything()
    );
    expect(faderInput()).toHaveAttribute("aria-valuetext", "Silent");
  });

  it("stays put when controlled without an update", async () => {
    render(Fader, { onValueChange: vi.fn(), value: -12 });
    await fireEvent.keyDown(faderInput(), { key: "ArrowUp" });
    expect(faderInput()).toHaveAttribute("aria-valuetext", "−12.0 dB");
  });

  it("commits keyboard changes", async () => {
    const onValueCommitted = vi.fn();
    render(Fader, { defaultValue: -3, onValueCommitted });
    await fireEvent.keyDown(faderInput(), { key: "PageUp" });
    expect(onValueCommitted).toHaveBeenCalledWith(3);
  });

  // The slider's pointer handling and ARIA come from Base UI upstream; bits-ui differs.
  it("is a slider over the position inside a group with Base UI's states", () => {
    render(Fader, { "aria-label": "Mic", defaultValue: 6, variant: "console" });
    const thumb = faderInput();
    expect(thumb).toHaveAttribute("aria-valuemin", "0");
    expect(thumb).toHaveAttribute("aria-valuemax", "1");
    expect(thumb).toHaveAttribute("aria-valuenow", "1");
    expect(thumb).toHaveAttribute("aria-orientation", "horizontal");
    expect(thumb).toHaveAttribute("data-slot", "fader-thumb");
    expect(thumb).toHaveAttribute("tabindex", "0");
    const root = screen.getByRole("group");
    expect(root).toHaveAttribute("data-slot", "fader");
    expect(root).toHaveAttribute("data-orientation", "horizontal");
    expect(root).toHaveAttribute("data-variant", "console");
    expect(root).toHaveAttribute("data-size", "default");
    expect(root).not.toHaveAttribute("data-at-detent");
    expect(root).not.toHaveAttribute("data-disabled");
    expect(
      document.querySelector("[data-slot='fader-control']")
    ).toContainElement(document.querySelector("[data-slot='fader-track']"));
  });

  it("follows a press on the track, then a drag, and commits on release", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(Fader, { defaultValue: -60, onValueChange, onValueCommitted });
    const track = layOutTrack();
    // Half of the -60..+6 range is -27 dB.
    await fireEvent.pointerDown(track, { button: 0, clientX: 100 });
    expect(onValueChange).toHaveBeenLastCalledWith(
      -27,
      expect.objectContaining({ reason: "track-press" })
    );
    expect(screen.getByRole("group")).toHaveAttribute("data-dragging");
    expect(faderInput()).toHaveAttribute("data-dragging");
    expect(faderInput()).toHaveFocus();
    await fireEvent.pointerMove(document, { clientX: 150 });
    expect(onValueChange).toHaveBeenLastCalledWith(
      -10.5,
      expect.objectContaining({ reason: "drag" })
    );
    // Alt drags at fineStep.
    await fireEvent.pointerMove(document, { altKey: true, clientX: 151 });
    expect(onValueChange).toHaveBeenLastCalledWith(-10.2, expect.anything());
    expect(onValueCommitted).not.toHaveBeenCalled();
    await fireEvent.pointerUp(document, { clientX: 151 });
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(onValueCommitted).toHaveBeenCalledWith(-10.2);
    expect(screen.getByRole("group")).not.toHaveAttribute("data-dragging");
    // Released: the pointer no longer moves the fader.
    await fireEvent.pointerMove(document, { clientX: 20 });
    expect(onValueChange).toHaveBeenCalledTimes(3);
  });

  it("snaps to its detents while dragging and marks them", async () => {
    const onValueChange = vi.fn();
    render(Fader, { defaultValue: -60, onValueChange });
    const track = layOutTrack();
    // 0 dB sits at 60/66 of the track, 181.8px; 180px is inside its detent.
    await fireEvent.pointerDown(track, { button: 0, clientX: 180 });
    expect(onValueChange).toHaveBeenLastCalledWith(0, expect.anything());
    expect(screen.getByRole("group")).toHaveAttribute("data-at-detent");
    await fireEvent.pointerUp(document);
  });

  it("keeps the thumb where it is grabbed, and does not commit a mere click", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(Fader, { defaultValue: -27, onValueChange, onValueCommitted });
    layOutTrack();
    // Grabbed 5px right of its centre at 100px.
    await fireEvent.pointerDown(faderInput(), { button: 0, clientX: 105 });
    await fireEvent.pointerUp(document, { clientX: 105 });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
    await fireEvent.pointerDown(faderInput(), { button: 0, clientX: 105 });
    await fireEvent.pointerMove(document, { clientX: 55 });
    expect(onValueChange).toHaveBeenLastCalledWith(
      -43.5,
      expect.objectContaining({ reason: "drag" })
    );
    await fireEvent.pointerUp(document, { clientX: 55 });
    expect(onValueCommitted).toHaveBeenCalledWith(-43.5);
  });

  it("runs bottom to top when vertical", async () => {
    const onValueChange = vi.fn();
    render(Fader, { defaultValue: 0, onValueChange, orientation: "vertical" });
    const track = layOutTrack(true);
    expect(faderInput()).toHaveAttribute("aria-orientation", "vertical");
    await fireEvent.pointerDown(track, { button: 0, clientY: 200 });
    expect(onValueChange).toHaveBeenLastCalledWith(-60, expect.anything());
    await fireEvent.pointerMove(document, { clientY: 0 });
    expect(onValueChange).toHaveBeenLastCalledWith(6, expect.anything());
    await fireEvent.pointerUp(document);
  });

  it("ignores the pointer and the keyboard when disabled", async () => {
    const onValueChange = vi.fn();
    render(Fader, { defaultValue: -12, disabled: true, onValueChange });
    const track = layOutTrack();
    expect(screen.getByRole("group")).toHaveAttribute("data-disabled");
    expect(faderInput()).toHaveAttribute("data-disabled");
    expect(faderInput()).toHaveAttribute("tabindex", "-1");
    await fireEvent.pointerDown(track, { button: 0, clientX: 100 });
    await fireEvent.keyDown(faderInput(), { key: "ArrowUp" });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("resets on a double-click of the thumb", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(Fader, { defaultValue: -12, onValueChange, onValueCommitted });
    await fireEvent.dblClick(faderInput());
    expect(onValueChange).toHaveBeenLastCalledWith(
      0,
      expect.objectContaining({ reason: "reset" })
    );
    expect(onValueCommitted).toHaveBeenCalledWith(0);
  });

  it("turns with the wheel only when allowed and focused", async () => {
    const onValueChange = vi.fn();
    render(Fader, { allowWheel: true, defaultValue: 0, onValueChange });
    const root = screen.getByRole("group");
    await fireEvent.wheel(root, { deltaY: -100 });
    expect(onValueChange).not.toHaveBeenCalled();
    faderInput().focus();
    await fireEvent.wheel(root, { deltaY: -100 });
    expect(onValueChange).toHaveBeenLastCalledWith(
      0.5,
      expect.objectContaining({ reason: "wheel" })
    );
  });

  it("names the fader and its thumb from its label, which focuses the thumb", async () => {
    render(FaderHost, { defaultValue: -6 });
    const label = screen.getByText("Microphone");
    expect(label).toHaveAttribute("data-slot", "fader-label");
    expect(screen.getByRole("group", { name: "Microphone" })).toBeTruthy();
    expect(faderInput()).toHaveAccessibleName("Microphone");
    await fireEvent.click(label);
    expect(faderInput()).toHaveFocus();
  });

  it("shows its value and scale, and resets from the reset button", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(FaderHost, { defaultValue: -6, onValueChange, onValueCommitted });
    expect(screen.getByText("−6.0 dB")).toHaveAttribute(
      "data-slot",
      "fader-value"
    );
    expect(
      document.querySelector("[data-slot='fader-scale'] [data-slot='db-scale']")
    ).toHaveAttribute("data-orientation", "horizontal");
    const range = document.querySelector<HTMLElement>(
      "[data-slot='fader-range']"
    );
    expect(range?.style.getPropertyValue("--fader-range-start")).toBe("0%");
    expect(
      Number.parseFloat(
        range?.style.getPropertyValue("--fader-range-size") ?? ""
      )
    ).toBeCloseTo((54 / 66) * 100);
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(reset).toHaveAttribute("data-modified");
    await fireEvent.click(reset);
    expect(onValueChange).toHaveBeenLastCalledWith(0, { reason: "reset" });
    expect(onValueCommitted).toHaveBeenCalledWith(0);
    expect(reset).toBeDisabled();
    expect(reset).not.toHaveAttribute("data-modified");
  });

  it("takes a typed value", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(FaderHost, {
      defaultValue: -6,
      editable: true,
      onValueChange,
      onValueCommitted,
    });
    await fireEvent.click(screen.getByRole("button", { name: "−6.0 dB" }));
    const input = screen.getByRole("textbox", { name: "Value in dB" });
    expect(input).toHaveFocus();
    expect(input).toHaveValue("-6");
    await fireEvent.input(input, { target: { value: "−12 dB" } });
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueChange).toHaveBeenLastCalledWith(-12, { reason: "input" });
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "−12.0 dB" })).toBeTruthy();
    // Escape leaves the value alone.
    await fireEvent.click(screen.getByRole("button", { name: "−12.0 dB" }));
    const editor = screen.getByRole("textbox", { name: "Value in dB" });
    await fireEvent.input(editor, { target: { value: "3" } });
    await fireEvent.keyDown(editor, { key: "Escape" });
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "−12.0 dB" })).toBeTruthy();
  });
});
