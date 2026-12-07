// Ported from the SoundPad cases in components/ui/mixer-and-media.test.tsx and
// components/ui/controls-effects.test.tsx.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import GridHost from "./__tests__/grid-host.svelte";
import PadHost from "./__tests__/pad-host.svelte";
import SoundPadProgress from "./sound-pad-progress.svelte";

const holdPad = (props: { loading?: boolean; onStop: () => void }) => ({
  hotkeyScope: "global" as const,
  hotkeys: true,
  pads: [
    {
      hotkey: "a",
      label: "A",
      loading: props.loading,
      mode: "hold" as const,
      onStop: props.onStop,
      onTrigger: vi.fn(),
    },
  ],
});

describe("SoundPad", () => {
  it("moves focus with arrow keys even when a trigger replaces the pad's slot", async () => {
    render(GridHost, {
      "aria-label": "Pads",
      pads: [
        { "data-slot": "context-menu-trigger", label: "One" },
        { "data-slot": "context-menu-trigger", label: "Two" },
      ],
    });
    const first = screen.getByRole("button", { name: "One" });
    first.focus();
    await fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: "Two" })).toHaveFocus();
  });

  it("keeps its accent when a trigger passes its own style", () => {
    render(PadHost, { accent: "red", label: "Pad", style: "--from-test: 1" });
    const pad = screen.getByRole("button", { name: "Pad" });
    expect(pad.style.getPropertyValue("--pad-accent")).toBe("red");
    expect(pad.style.getPropertyValue("--from-test")).toBe("1");
  });

  it("caps grid columns and keeps a minimum pad width", () => {
    render(GridHost, {
      "aria-label": "Pads",
      columns: 4,
      pads: [{ label: "Pad" }],
      style: "--from-test: 1",
    });
    const grid = screen.getByRole("group", { name: "Pads" });
    const columns = grid.style.getPropertyValue("--pad-columns");
    expect(columns).toContain("auto-fill");
    expect(columns).toContain("/ 4");
    expect(grid.style.getPropertyValue("--from-test")).toBe("1");
  });

  it("toggles in toggle mode", async () => {
    const onTrigger = vi.fn();
    const onStop = vi.fn();
    const { rerender } = render(PadHost, {
      label: "Pad",
      mode: "toggle",
      onStop,
      onTrigger,
    });
    const pad = screen.getByRole("button", { name: "Pad" });
    await fireEvent.pointerDown(pad, { button: 0 });
    expect(onTrigger).toHaveBeenCalledTimes(1);
    await rerender({ playing: true });
    expect(pad).toHaveAttribute("aria-pressed", "true");
    await fireEvent.pointerDown(pad, { button: 0 });
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("stops a hold pad on release", async () => {
    const onStop = vi.fn();
    render(PadHost, {
      label: "Hold",
      mode: "hold",
      onStop,
      onTrigger: vi.fn(),
    });
    const pad = screen.getByRole("button", { name: "Hold" });
    await fireEvent.pointerDown(pad, { button: 0 });
    await fireEvent.pointerUp(pad);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("triggers from a grid hotkey but not while typing", async () => {
    const onTrigger = vi.fn();
    render(GridHost, {
      hotkeyScope: "global",
      hotkeys: true,
      pads: [{ hotkey: "q", label: "Q", onTrigger }],
      withInput: true,
    });
    await fireEvent.keyDown(document.body, { key: "q" });
    await fireEvent.keyUp(document.body, { key: "q" });
    expect(onTrigger).toHaveBeenCalledTimes(1);
    await fireEvent.keyDown(screen.getByRole("textbox"), { key: "q" });
    expect(onTrigger).toHaveBeenCalledTimes(1);
  });

  it("releases a held hotkey when its pad goes away", async () => {
    const onStop = vi.fn();
    const { rerender } = render(GridHost, holdPad({ onStop }));
    await fireEvent.keyDown(document, { key: "a" });
    expect(onStop).not.toHaveBeenCalled();
    await rerender(holdPad({ loading: true, onStop }));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("releases a held hotkey when the window loses focus", async () => {
    const onStop = vi.fn();
    render(GridHost, holdPad({ onStop }));
    await fireEvent.keyDown(document, { key: "a" });
    await fireEvent.blur(window);
    expect(onStop).toHaveBeenCalledTimes(1);
  });
});

describe("SoundPadProgress", () => {
  it("renders a declarative value", () => {
    const { container } = render(SoundPadProgress, { value: 0.5 });
    const progress = container.querySelector<HTMLElement>(
      "[data-slot='sound-pad-progress']"
    );
    expect(progress?.getAttribute("style")).toContain("--pad-progress: 0.5000");
  });
});
