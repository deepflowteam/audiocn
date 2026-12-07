// Ported from components/ui/tempo-control.test.tsx. user-event's typing is
// spelled out as input events.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import TempoControlPadDemo from "$lib/examples/tempo-control/tempo-control-pad.svelte";

import Composed from "./__tests__/composed.svelte";
import ConfigHost from "./__tests__/config-host.svelte";
import TempoControl from "./tempo-control.svelte";

const input = () =>
  screen.getByRole("textbox", { name: "Tempo in beats per minute" });
const tapAt = async (time: number) => {
  vi.spyOn(performance, "now").mockReturnValue(time);
  await fireEvent.click(screen.getByRole("button", { name: "Tap tempo" }));
};
const type = (value: string) => fireEvent.input(input(), { target: { value } });

afterEach(() => vi.restoreAllMocks());

describe("TempoControl", () => {
  it("rounds fractional defaults, typed values and commits to whole BPM", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(TempoControl, {
      defaultValue: 123.6,
      onValueChange,
      onValueCommitted,
    });
    expect(input()).toHaveValue("124");
    await type("96.4");
    await fireEvent.blur(input());
    expect(input()).toHaveValue("96");
    expect(onValueChange).toHaveBeenLastCalledWith(
      96,
      expect.objectContaining({ reason: "input" })
    );
    expect(onValueCommitted).toHaveBeenLastCalledWith(96);
    await fireEvent.keyDown(input(), { altKey: true, key: "ArrowUp" });
    expect(input()).toHaveValue("97");
  });

  it("rounds controlled BPM and fractional large steps", async () => {
    const onValueChange = vi.fn();
    render(TempoControl, { largeStep: 2.5, onValueChange, value: 90.6 });
    expect(input()).toHaveValue("91");
    await fireEvent.keyDown(input(), { key: "ArrowUp", shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(
      94,
      expect.objectContaining({ reason: "keyboard" })
    );
    expect(input()).toHaveValue("91");
  });

  it("uses the visible label when the default aria-label is removed", () => {
    render(Composed, {
      input: { "aria-label": undefined, id: "delay-tempo" },
      label: { for: "delay-tempo", text: "Delay tempo" },
      tap: null,
    });
    expect(screen.getByRole("textbox")).toHaveAccessibleName("Delay tempo");
  });

  it("labels its input and waits for two taps", async () => {
    const onValueChange = vi.fn();
    render(TempoControl, { onValueChange });
    expect(input()).toHaveValue("120");
    await tapAt(0);
    expect(onValueChange).not.toHaveBeenCalled();
    await tapAt(600);
    expect(input()).toHaveValue("100");
    expect(onValueChange).toHaveBeenLastCalledWith(
      100,
      expect.objectContaining({ reason: "tap" })
    );
  });

  it("averages intervals instead of averaging BPM estimates", async () => {
    render(TempoControl);
    await tapAt(0);
    await tapAt(400);
    await tapAt(1000);
    expect(input()).toHaveValue("120");
  });

  it("keeps only four recent intervals", async () => {
    render(TempoControl);
    await tapAt(0);
    await tapAt(1000);
    for (let index = 1; index <= 4; index += 1) {
      await tapAt(1000 + index * 500);
    }
    expect(input()).toHaveValue("120");
  });

  it("starts again after an idle pause without changing BPM on the first tap", async () => {
    render(TempoControl);
    await tapAt(0);
    await tapAt(600);
    await tapAt(4000);
    expect(input()).toHaveValue("100");
    await tapAt(4500);
    expect(input()).toHaveValue("120");
  });

  it("honours a custom timeout", async () => {
    render(TempoControl, { tapTimeout: 3000 });
    await tapAt(0);
    await tapAt(600);
    await tapAt(3700);
    expect(input()).toHaveValue("100");
    await tapAt(4200);
    expect(input()).toHaveValue("120");
  });

  it("accepts gaps up to two seconds and resets above two seconds", async () => {
    render(TempoControl, { min: 1 });
    await tapAt(0);
    await tapAt(1999);
    expect(input()).toHaveValue("30");
    await tapAt(4000);
    expect(input()).toHaveValue("30");
    await tapAt(4500);
    expect(input()).toHaveValue("120");
  });

  it("reacquires a slower tempo after a short pause", async () => {
    render(TempoControl);
    for (const time of [0, 250, 500, 750, 1000]) {
      await tapAt(time);
    }
    expect(input()).toHaveValue("240");
    await tapAt(3200);
    expect(input()).toHaveValue("240");
    for (const time of [4200, 5200]) {
      await tapAt(time);
    }
    expect(input()).toHaveValue("60");
  });

  it("supports tapping the default minimum without a timeout override", async () => {
    render(TempoControl);
    await tapAt(0);
    await tapAt(2000);
    expect(input()).toHaveValue("30");
  });

  it("keeps smoothing normal timing variation", async () => {
    render(TempoControl);
    for (const time of [0, 500, 1050, 1500, 2020]) {
      await tapAt(time);
    }
    expect(input()).toHaveValue("119");
  });

  it("does not treat a single missed beat as a new tempo", async () => {
    render(TempoControl);
    for (const time of [0, 500, 1000, 2000, 2500]) {
      await tapAt(time);
    }
    expect(input()).toHaveValue("96");
  });

  it("ignores duplicate and accidental rapid taps without moving the last timestamp", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    await tapAt(0);
    await tapAt(0);
    await tapAt(40);
    expect(onValueCommitted).not.toHaveBeenCalled();
    await tapAt(600);
    expect(onValueCommitted).toHaveBeenLastCalledWith(100);
  });

  it("clamps tapped BPM to the configured bounds", async () => {
    render(TempoControl, { max: 180, min: 60, tapTimeout: 3000 });
    await tapAt(0);
    await tapAt(100);
    expect(input()).toHaveValue("180");
    await tapAt(4000);
    await tapAt(6000);
    expect(input()).toHaveValue("60");
  });

  it("rounds tapped BPM to the nearest integer", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    await tapAt(0);
    await tapAt(487);
    expect(onValueCommitted).toHaveBeenLastCalledWith(123);
  });

  it("reports a tap without changing a parent-controlled value", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(TempoControl, { onValueChange, value: 90 });
    await tapAt(0);
    await tapAt(500);
    expect(onValueChange).toHaveBeenLastCalledWith(120, expect.anything());
    expect(input()).toHaveValue("90");
    await rerender({ onValueChange, value: 120 });
    expect(input()).toHaveValue("120");
  });

  it("commits a measured tempo even when its value is unchanged", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueChange, onValueCommitted });
    await tapAt(0);
    await tapAt(500);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).toHaveBeenCalledWith(120);
  });

  it("steps, clamps and commits using the number field's keyboard controls", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    await fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(input()).toHaveValue("121");
    await fireEvent.keyDown(input(), { key: "ArrowDown", shiftKey: true });
    expect(input()).toHaveValue("111");
    await fireEvent.keyDown(input(), { key: "Home" });
    expect(input()).toHaveValue("30");
    await fireEvent.keyDown(input(), { key: "End" });
    expect(input()).toHaveValue("600");
    expect(onValueCommitted).toHaveBeenLastCalledWith(600);
  });

  it("steps by the large step with Page Up and Page Down", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    await fireEvent.keyDown(input(), { key: "PageUp" });
    expect(input()).toHaveValue("130");
    await fireEvent.keyDown(input(), { key: "PageDown" });
    await fireEvent.keyDown(input(), { key: "PageDown" });
    expect(input()).toHaveValue("110");
    expect(onValueCommitted).toHaveBeenLastCalledWith(110);
  });

  it("commits and reformats typed BPM on Enter, once", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    await type("700.4");
    expect(input()).toHaveValue("700.4");
    await fireEvent.keyDown(input(), { key: "Enter" });
    expect(input()).toHaveValue("600");
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(600);
    await fireEvent.blur(input());
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
  });

  it("refuses characters that are not part of a number", async () => {
    const onValueChange = vi.fn();
    render(TempoControl, { onValueChange });
    await type("12a");
    expect(input()).toHaveValue("120");
    expect(onValueChange).not.toHaveBeenCalled();
    // A typed letter is stopped before it reaches the field; a digit is not.
    expect(await fireEvent.keyDown(input(), { key: "a" })).toBe(false);
    expect(await fireEvent.keyDown(input(), { key: "7" })).toBe(true);
    // BPM is never negative, so the minus sign is refused too.
    expect(await fireEvent.keyDown(input(), { key: "-" })).toBe(false);
  });

  it("accepts typed BPM and resets tap history after an edit", async () => {
    render(TempoControl);
    await tapAt(0);
    await type("");
    await type("9");
    await type("95");
    await fireEvent.blur(input());
    expect(input()).toHaveValue("95");
    await tapAt(500);
    expect(input()).toHaveValue("95");
    await tapAt(1000);
    expect(input()).toHaveValue("120");
  });

  it("resets tap history on partial input while preserving consumer handlers", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    const oninput = vi.fn();
    render(Composed, {
      input: { oninput },
      root: { onValueChange, onValueCommitted },
    });
    await tapAt(0);
    await type(".");
    expect(input()).toHaveValue(".");
    expect(oninput).toHaveBeenCalledTimes(1);
    await fireEvent.blur(input());
    await tapAt(600);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommitted).not.toHaveBeenCalled();
    await tapAt(1200);
    expect(input()).toHaveValue("100");
    expect(onValueChange).toHaveBeenLastCalledWith(
      100,
      expect.objectContaining({ reason: "tap" })
    );
    expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(100);
  });

  it("restores the last numeric value when an empty edit is blurred", async () => {
    const onValueChange = vi.fn();
    render(TempoControl, { defaultValue: 96, onValueChange });
    await type("");
    expect(input()).toHaveValue("");
    await fireEvent.blur(input());
    expect(input()).toHaveValue("96");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("inherits disabled state and resets taps when re-enabled", async () => {
    const { rerender } = render(ConfigHost, { disabled: false });
    const originalInput = input();
    await tapAt(0);
    await rerender({ disabled: true });
    expect(input()).toBeDisabled();
    expect(input()).toBe(originalInput);
    expect(screen.getByRole("button")).toBeDisabled();
    expect(
      document.querySelector('[data-slot="tempo-control"]')
    ).toHaveAttribute("data-disabled");
    await rerender({ disabled: false });
    await tapAt(600);
    expect(input()).toBe(originalInput);
    expect(input()).toHaveValue("120");
    await tapAt(1200);
    expect(input()).toHaveValue("100");
  });

  it("keeps read-only input focusable and disables tap", async () => {
    render(TempoControl, { readOnly: true });
    expect(input()).toHaveAttribute("readonly");
    expect(input()).not.toBeDisabled();
    expect(screen.getByRole("button")).toBeDisabled();
    await fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(input()).toHaveValue("120");
  });

  it("allows a consumer to cancel a tap", async () => {
    const onValueCommitted = vi.fn();
    render(Composed, {
      root: { onValueCommitted },
      tap: { onclick: (event) => event.preventDefault() },
    });
    await tapAt(0);
    await tapAt(500);
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("prevents held activation keys from generating repeated taps", async () => {
    render(TempoControl);
    expect(
      await fireEvent.keyDown(screen.getByRole("button"), {
        key: "Enter",
        repeat: true,
      })
    ).toBe(false);
    expect(
      await fireEvent.keyDown(screen.getByRole("button"), {
        key: " ",
        repeat: true,
      })
    ).toBe(false);
  });

  it("supports a sound pad as the only tap trigger", async () => {
    render(TempoControlPadDemo);
    const pad = screen.getByRole("button", { name: "Tap tempo" });
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(pad).toHaveAttribute("data-sound-pad");
    vi.spyOn(performance, "now").mockReturnValue(0);
    await fireEvent.pointerDown(pad, { button: 0 });
    await fireEvent.pointerUp(pad);
    await fireEvent.click(pad);
    vi.spyOn(performance, "now").mockReturnValue(600);
    await fireEvent.pointerDown(pad, { button: 0 });
    await fireEvent.pointerUp(pad);
    await fireEvent.click(pad);
    expect(screen.getByRole("status", { name: "Tempo" })).toHaveTextContent(
      "100 BPM"
    );
  });

  it("does not register page-wide tapping shortcuts", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    await fireEvent.keyDown(document.body, { key: " " });
    await fireEvent.keyDown(document.body, { key: " " });
    expect(onValueCommitted).not.toHaveBeenCalled();
  });

  it("does not double count Space on the focused default trigger", async () => {
    const onValueCommitted = vi.fn();
    render(TempoControl, { onValueCommitted });
    const button = screen.getByRole("button");
    button.focus();
    // What a browser does for Space on a button: the key, then one click.
    const pressSpace = async () => {
      await fireEvent.keyDown(button, { key: " " });
      await fireEvent.keyUp(button, { key: " " });
      await fireEvent.click(button);
    };
    vi.spyOn(performance, "now").mockReturnValue(0);
    await pressSpace();
    vi.spyOn(performance, "now").mockReturnValue(600);
    await pressSpace();
    expect(input()).toHaveValue("100");
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
  });

  it("forwards refs, labels, classes and form names", () => {
    const onInputRef = vi.fn();
    const { container } = render(Composed, {
      input: { "aria-label": "Delay BPM" },
      onInputRef,
      root: { class: "gap-4", name: "tempo" },
      tapLabel: "Measure",
    });
    expect(
      screen.getByRole("textbox", { name: "Delay BPM" })
    ).toBeInTheDocument();
    expect(onInputRef).toHaveBeenCalledWith(expect.any(HTMLInputElement));
    expect(screen.getByRole("button")).toHaveTextContent("Measure");
    expect(container.querySelector('[data-slot="tempo-control"]')).toHaveClass(
      "gap-4"
    );
    expect(container.querySelector('input[name="tempo"]')).toHaveValue(120);
  });
});
