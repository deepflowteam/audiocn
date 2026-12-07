// The ParameterSlider cases of components/ui/controls.test.tsx and
// components/ui/controls-effects.test.tsx, and cases for the parts upstream
// leaves to Base UI's own tests: the number field and the track.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import SliderHost from "./__tests__/slider-host.svelte";

const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="${name}"]`);

describe("ParameterSlider", () => {
  it("steps within its range and labels the thumb", async () => {
    const onValueChange = vi.fn();
    render(SliderHost, {
      label: "Sync",
      max: 1000,
      min: -1000,
      onValueChange,
      step: 5,
      unit: "ms",
    });
    const thumb = screen.getByRole("slider", { name: "Sync" });
    await fireEvent.keyDown(thumb, { key: "ArrowUp" });
    expect(onValueChange).toHaveBeenLastCalledWith(-995, expect.anything());
    await fireEvent.keyDown(thumb, { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith(1000, expect.anything());
  });

  it("steps from the parent's value after it rejected a change", async () => {
    const onValueChange = vi.fn();
    const props = { max: 10, min: 0, onValueChange, step: 1, value: 0 };
    const { rerender } = render(SliderHost, { ...props, class: "a" });
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowUp" });
    // An unrelated re-render; the parent still says 0.
    await rerender({ ...props, class: "b" });
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowUp" });
    const reported = onValueChange.mock.calls.map(([value]) => value);
    expect(reported).toContain(1);
    expect(reported).not.toContain(2);
  });

  it("marks every part with a slot and describes the thumb", () => {
    render(SliderHost, {
      defaultValue: 250,
      full: true,
      label: "Sync",
      marks: [{ value: 0 }, { label: "Top", value: 1000 }],
      max: 1000,
      step: 5,
      unit: "ms",
    });
    for (const name of [
      "parameter-slider",
      "parameter-slider-header",
      "parameter-slider-label",
      "parameter-slider-reset",
      "parameter-slider-value",
      "parameter-slider-input-group",
      "parameter-slider-input",
      "parameter-slider-unit",
      "parameter-slider-control",
      "parameter-slider-track",
      "parameter-slider-range",
      "parameter-slider-thumb",
      "parameter-slider-marks",
      "parameter-slider-description",
    ]) {
      expect(slot(name)).not.toBeNull();
    }
    const thumb = screen.getByRole("slider", { name: "Sync" });
    expect(thumb).toHaveAttribute("data-slot", "parameter-slider-thumb");
    expect(thumb).toHaveAttribute("aria-valuetext", "250 ms");
    expect(thumb).toHaveAccessibleDescription("About this one.");
    expect(slot("parameter-slider-value")).toHaveTextContent("250 ms");
    expect(slot("parameter-slider-marks")).toHaveTextContent("0 ms");
    expect(slot("parameter-slider-marks")).toHaveTextContent("Top");
    expect(
      slot("parameter-slider-range")?.style.getPropertyValue(
        "--parameter-range-size"
      )
    ).toBe("25%");
    expect(screen.getByRole("group", { name: "Sync" })).toBe(
      slot("parameter-slider")
    );
  });

  it("resets to the default value from the button and a double-click", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(SliderHost, {
      defaultValue: 20,
      full: true,
      label: "Depth",
      onValueChange,
      onValueCommitted,
    });
    const root = slot("parameter-slider");
    const reset = screen.getByRole("button", { name: "Reset" });
    expect(reset).toBeDisabled();
    expect(root).not.toHaveAttribute("data-modified");
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "PageUp" });
    expect(root).toHaveAttribute("data-modified");
    expect(reset).toBeEnabled();
    await fireEvent.click(reset);
    expect(onValueChange).toHaveBeenLastCalledWith(20, { reason: "reset" });
    expect(onValueCommitted).toHaveBeenLastCalledWith(20);
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "Home" });
    await fireEvent.dblClick(screen.getByRole("slider"));
    expect(onValueChange).toHaveBeenLastCalledWith(20, { reason: "reset" });
  });

  it("keeps a value that falls between two positions of the track", async () => {
    // On a log scale one hertz near the top is far less than a track step.
    const onValueChange = vi.fn();
    render(SliderHost, {
      defaultValue: 10_001,
      max: 20_000,
      min: 20,
      onValueChange,
      scale: "log",
    });
    await Promise.resolve();
    expect(onValueChange).not.toHaveBeenCalled();
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowUp" });
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([10_002]);
  });

  it("is disabled with its parts", () => {
    render(SliderHost, { disabled: true, full: true, label: "Depth" });
    expect(slot("parameter-slider")).toHaveAttribute("data-disabled");
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-disabled", "true");
  });
});

describe("ParameterSliderInput", () => {
  const field = () => screen.getByRole("textbox", { name: "Sync" });
  const renderField = (props: Record<string, unknown> = {}) => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(SliderHost, {
      full: true,
      label: "Sync",
      largeStep: 50,
      max: 1000,
      min: -1000,
      onValueChange,
      onValueCommitted,
      step: 5,
      unit: "ms",
      ...props,
    });
    return { onValueChange, onValueCommitted };
  };

  it("shows the value with the step's digits and steps from the keyboard", async () => {
    const { onValueChange, onValueCommitted } = renderField({
      defaultValue: 0,
    });
    expect(field()).toHaveValue("0");
    await fireEvent.keyDown(field(), { key: "ArrowUp" });
    expect(field()).toHaveValue("5");
    expect(onValueChange).toHaveBeenLastCalledWith(
      5,
      expect.objectContaining({ reason: "input" })
    );
    expect(onValueCommitted).toHaveBeenLastCalledWith(5);
    await fireEvent.keyDown(field(), { key: "ArrowDown", shiftKey: true });
    expect(field()).toHaveValue("-45");
    await fireEvent.keyDown(field(), { key: "PageUp" });
    expect(field()).toHaveValue("5");
    await fireEvent.keyDown(field(), { key: "End" });
    expect(field()).toHaveValue("1,000");
    await fireEvent.keyDown(field(), { key: "Home" });
    expect(field()).toHaveValue("-1,000");
    expect(screen.getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      "-1000 ms"
    );
  });

  it("reports typed numbers as they come, and commits on blur", async () => {
    const { onValueChange, onValueCommitted } = renderField({
      defaultValue: 0,
    });
    await fireEvent.input(field(), { target: { value: "-12" } });
    expect(onValueChange).toHaveBeenLastCalledWith(
      -12,
      expect.objectContaining({ reason: "input" })
    );
    expect(onValueCommitted).not.toHaveBeenCalled();
    await fireEvent.input(field(), { target: { value: "-1250.6" } });
    // Out of range: the value clamps, the text waits for the commit.
    expect(onValueChange).toHaveBeenLastCalledWith(-1000, expect.anything());
    expect(field()).toHaveValue("-1250.6");
    await fireEvent.blur(field());
    expect(field()).toHaveValue("-1,000");
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(-1000);
  });

  it("keeps the value when the field is cleared", async () => {
    const { onValueChange, onValueCommitted } = renderField({
      defaultValue: 40,
    });
    await fireEvent.input(field(), { target: { value: "" } });
    expect(field()).toHaveValue("");
    await fireEvent.blur(field());
    expect(field()).toHaveValue("40");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("formats decimals from the step", async () => {
    renderField({ defaultValue: 1.5, max: 10, min: 0, step: 0.25, unit: "dB" });
    expect(field()).toHaveValue("1.50");
    await fireEvent.keyDown(field(), { key: "ArrowUp" });
    expect(field()).toHaveValue("1.75");
  });

  it("scrubs the value by dragging the unit", async () => {
    const { onValueChange, onValueCommitted } = renderField({
      defaultValue: 0,
    });
    const unit = slot("parameter-slider-unit")?.parentElement;
    if (!unit) {
      throw new Error("No scrub area rendered.");
    }
    expect(unit).toHaveAttribute("role", "presentation");
    const move = (movementX: number) => {
      const event = new MouseEvent("pointermove", { bubbles: true });
      Object.defineProperty(event, "movementX", { value: movementX });
      window.dispatchEvent(event);
    };
    await fireEvent.pointerDown(unit, { button: 0, pointerType: "mouse" });
    expect(slot("parameter-slider-input-group")).toHaveAttribute(
      "data-scrubbing"
    );
    move(3);
    expect(onValueChange).toHaveBeenLastCalledWith(
      15,
      expect.objectContaining({ reason: "input" })
    );
    move(-4);
    expect(onValueChange).toHaveBeenLastCalledWith(-5, expect.anything());
    expect(onValueCommitted).not.toHaveBeenCalled();
    window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(-5);
    move(10);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it("leaves the unit alone without scrub, and out when there is none", () => {
    renderField({ unit: undefined });
    expect(slot("parameter-slider-unit")).toBeNull();
  });
});

describe("number field", () => {
  it("is the same file in parameter-slider and tempo-control", () => {
    const read = (folder: string) =>
      readFileSync(
        join(import.meta.dirname, "..", folder, "number-field.svelte.ts"),
        "utf-8"
      );
    expect(read("parameter-slider")).toBe(read("tempo-control"));
  });
});
