// Ported from components/ui/lcd-display.test.tsx. user-event's clicks are the
// events bits-ui's Select listens to: a click on the trigger, a pointer
// released on an item.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import EffortRow from "./__tests__/effort-row.svelte";
import Parts from "./__tests__/parts.svelte";
import ProbeHost from "./__tests__/probe-host.svelte";
import ValueHost from "./__tests__/value-host.svelte";
import LcdDisplayStatus from "./lcd-display-status.svelte";
import LcdDisplay from "./lcd-display.svelte";

const root = (container: HTMLElement) =>
  container.querySelector<HTMLElement>("[data-slot='lcd-display']");

/** Opens the select and returns the named choice. */
const openAndFind = async (name: string) => {
  await fireEvent.click(screen.getByRole("combobox"));
  return screen.findByRole("option", { name });
};

const pick = async (option: HTMLElement) => {
  await fireEvent.pointerDown(option);
  await fireEvent.pointerUp(option);
};

/** Mutation records arrive as a microtask. */
const mutations = () => Promise.resolve();

// A failed test mustn't leave its fake animation frames to the next one.
afterEach(() => {
  vi.useRealTimers();
});

describe("LcdDisplay", () => {
  it("marks every part with a slot and merges className last", () => {
    const { container } = render(Parts);
    for (const slot of [
      "lcd-display",
      "lcd-display-screen",
      "lcd-display-content",
      "lcd-display-row",
      "lcd-display-label",
      "lcd-display-value",
      "lcd-display-separator",
      "lcd-display-status",
    ]) {
      expect(container.querySelector(`[data-slot="${slot}"]`)).not.toBeNull();
    }
    expect(root(container)).toHaveClass("text-2xl");
    expect(root(container)).not.toHaveClass("text-lg");
    expect(screen.getByText("128")).toHaveClass("text-white");
    expect(screen.getByRole("group")).toBe(root(container));
    expect(screen.getByRole("separator")).toBeInTheDocument();
  });

  it("sets the ink from variant and the text from size", () => {
    const { container } = render(LcdDisplay, { size: "lg", variant: "green" });
    expect(root(container)).toHaveAttribute("data-variant", "green");
    expect(root(container)).toHaveAttribute("data-size", "lg");
    expect(root(container)).toHaveClass("text-2xl");
    expect(root(container)?.className).toContain(
      "--lcd-display-ink:oklch(0.85_0.19_142)"
    );
  });

  it("follows the theme unless an appearance is pinned", async () => {
    const { container, rerender } = render(LcdDisplay);
    // Backlit with dark pixels by default, and the glowing set under `.dark`.
    expect(root(container)).toHaveAttribute("data-appearance", "auto");
    expect(root(container)?.className).toContain(
      "[--lcd-display-lit:color-mix(in_oklab,var(--lcd-display-ink),black_62%)]"
    );
    expect(root(container)?.className).toContain(
      "dark:[--lcd-display-lit:var(--lcd-display-ink)]"
    );
    await rerender({ appearance: "dark" });
    expect(root(container)).toHaveAttribute("data-appearance", "dark");
    expect(root(container)?.className).toContain(
      "[--lcd-display-lit:var(--lcd-display-ink)]"
    );
    expect(root(container)?.className).not.toContain("dark:");
    expect(root(container)?.className).not.toContain("black_62%");
    await rerender({ appearance: "light" });
    expect(root(container)?.className).toContain("black_62%");
    expect(root(container)?.className).not.toContain("dark:");
  });

  it("takes the ink from the theme's primary colour by default", () => {
    const { container } = render(LcdDisplay);
    expect(root(container)).toHaveAttribute("data-variant", "primary");
    expect(root(container)?.className).toContain(
      "[--lcd-display-ink:var(--primary)]"
    );
  });

  it("drops the dot mask and scanlines when asked", () => {
    const { container } = render(LcdDisplay, {
      matrix: false,
      scanlines: false,
    });
    expect(root(container)).not.toHaveAttribute("data-matrix");
    const content = container.querySelector(
      "[data-slot='lcd-display-content']"
    );
    expect(content?.className).not.toContain("mask-");
    const glass = container.querySelector("[data-slot='lcd-display-screen']");
    expect(glass?.className).not.toContain("repeating-linear-gradient");
  });

  it("announces a value only when live", () => {
    render(ValueHost, { text: "Quiet" });
    render(ValueHost, { live: true, text: "Loud" });
    expect(screen.getByText("Quiet")).not.toHaveAttribute("aria-live");
    expect(screen.getByText("Loud")).toHaveAttribute("aria-live", "polite");
  });

  it("flickers a value when its text changes", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
    const { rerender } = render(ValueHost, { text: "Low" });
    const value = screen.getByText("Low");
    expect(value).not.toHaveAttribute("data-changed");
    await rerender({ text: "High" });
    await mutations();
    expect(value).toHaveAttribute("data-changed");
    vi.advanceTimersByTime(100);
    expect(value).not.toHaveAttribute("data-changed");
  });

  it("keeps a caller's ref beside its own", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame"] });
    let element: HTMLElement | null = null;
    const { rerender } = render(ValueHost, {
      onRef: (next) => {
        element = next;
      },
      text: "Low",
    });
    expect(element).toBe(screen.getByText("Low"));
    await rerender({ text: "High" });
    await mutations();
    expect(element).toHaveAttribute("data-changed");
  });

  it("blinks the status pixel by state", () => {
    const { container } = render(LcdDisplayStatus, { state: "busy" });
    const status = container.querySelector("[data-slot='lcd-display-status']");
    expect(status).toHaveAttribute("data-state", "busy");
    expect(status).toHaveAttribute("aria-hidden");
  });
});

describe("LcdDisplaySelect", () => {
  it("names the trigger by its row's label and shows the item label", () => {
    render(EffortRow);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAccessibleName("Effort");
    expect(trigger).toHaveTextContent("High");
  });

  it("keeps the default cursor on the trigger, like every button in the kit", () => {
    render(EffortRow);
    expect(screen.getByRole("combobox").className).not.toMatch(/\bcursor-/u);
  });

  it("picks a choice from the popup", async () => {
    const onValueChange = vi.fn();
    render(EffortRow, { onValueChange });
    const option = await openAndFind("Low");
    expect(screen.getByRole("combobox")).toHaveAttribute("data-popup-open");
    const popup = option.closest("[data-slot='lcd-display-select-content']");
    expect(popup).toHaveAttribute("data-variant", "primary");
    // The popup is portalled, so it carries the display's look itself.
    expect(popup).toHaveAttribute("data-appearance", "auto");
    expect(popup?.closest("[data-slot='lcd-display']")).toBeNull();
    expect(
      popup?.querySelector("[data-slot='lcd-display-select-indicator']")
    ).not.toBeNull();
    await pick(option);
    expect(onValueChange).toHaveBeenLastCalledWith("low");
    expect(screen.getByRole("combobox")).toHaveTextContent("Low");
    expect(screen.getByRole("combobox")).not.toHaveAttribute("data-popup-open");
  });

  it("flickers the trigger when the choice changes", async () => {
    render(EffortRow);
    const trigger = screen.getByRole("combobox");
    await pick(await openAndFind("Low"));
    await mutations();
    // The select redraws the value on its own, outside the trigger.
    expect(trigger).toHaveAttribute("data-changed");
  });

  it("names the trigger by a label with its own id", () => {
    render(EffortRow, { labelId: "effort-label" });
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("aria-labelledby", "effort-label");
    expect(trigger).toHaveAccessibleName("Effort");
  });

  it("tells parts on its screen its settings, and nothing outside one", () => {
    const seen: (string | null)[] = [];
    render(ProbeHost, { seen });
    expect(seen).toEqual([null, "lg false"]);
  });

  it("keeps a select's popup on the defaults outside a display", async () => {
    render(EffortRow, { bare: true });
    expect(screen.getByRole("combobox")).toHaveAccessibleName("Effort");
    const option = await openAndFind("Low");
    const popup = option.closest("[data-slot='lcd-display-select-content']");
    expect(popup).toHaveAttribute("data-appearance", "auto");
    expect(popup).toHaveAttribute("data-variant", "primary");
  });

  it("carries a custom ink into the portalled popup", async () => {
    // A literal colour, where upstream uses `var(--chart-1)`: this jsdom
    // resolves `var()` in computed styles, and the theme is not loaded here.
    render(EffortRow, { style: "--lcd-display-ink: rebeccapurple" });
    const option = await openAndFind("Low");
    const popup = option.closest<HTMLElement>(
      "[data-slot='lcd-display-select-content']"
    );
    expect(popup?.style.getPropertyValue("--lcd-display-ink")).toBe(
      "rebeccapurple"
    );
  });
});
