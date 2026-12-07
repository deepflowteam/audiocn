// Ported from components/ui/controls.test.tsx (Knob, DialProvider) and
// components/ui/controls-effects.test.tsx (the knob's wheel).
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { createClickSound } from "$lib/registry/lib/audio/click.js";
import { createFakeAudioContext } from "../../../../test/fake-audio.js";

import DialHost from "./__tests__/dial-host.svelte";
import HuggingDial from "./__tests__/hugging-dial.svelte";
import KnobHost from "./__tests__/knob-host.svelte";
import TwoKnobs from "./__tests__/two-knobs.svelte";
import { parseKnobValue } from "./context.js";
import Knob from "./knob.svelte";

/** The shared AudioContext the knob clicks through, null like on the server. */
const audio = vi.hoisted(() => {
  const shared = {
    context: null as AudioContext | null,
    getSharedAudioContext: vi.fn((): AudioContext | null => shared.context),
  };
  return shared;
});

vi.mock(
  import("$lib/registry/hooks/use-audio-context.svelte.js"),
  async (importOriginal) => ({
    ...(await importOriginal()),
    getSharedAudioContext: audio.getSharedAudioContext,
  })
);

/** A clock that only moves forward, 100 ms per read, past every click limit. */
const clock = { now: 0 };
const spaceClicksApart = () => {
  vi.spyOn(performance, "now").mockImplementation(() => {
    clock.now += 100;
    return clock.now;
  });
  onTestFinished(() => {
    vi.restoreAllMocks();
  });
};

/** The knob's dial, laid out as a 100px square at the page origin. */
const circularDial = () => {
  const dial = screen.getByRole("slider");
  dial.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  dial.setPointerCapture = vi.fn();
  dial.hasPointerCapture = vi.fn(() => true);
  dial.releasePointerCapture = vi.fn();
  return dial;
};

describe("Knob", () => {
  it("is a slider that responds to the keyboard and double-click", async () => {
    const onValueChange = vi.fn();
    render(Knob, { "aria-label": "Gain", defaultValue: 50, onValueChange });
    const dial = screen.getByRole("slider");
    expect(dial).toHaveAttribute("aria-valuenow", "50");
    await fireEvent.keyDown(dial, { key: "ArrowUp", shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(60, expect.anything());
    await fireEvent.dblClick(dial);
    expect(onValueChange).toHaveBeenLastCalledWith(50, expect.anything());
  });

  it("keeps its angle when given a style", () => {
    render(KnobHost, {
      dial: true,
      dialStyle: "--from-test: 1",
      knob: { "aria-label": "Gain", defaultValue: 50 },
    });
    const dial = screen.getByRole("slider");
    expect(dial.style.getPropertyValue("--knob-angle")).not.toBe("");
    expect(dial.style.getPropertyValue("--from-test")).toBe("1");
  });

  it("resets on Alt+click", async () => {
    const onValueChange = vi.fn();
    render(Knob, { "aria-label": "Gain", defaultValue: 50, onValueChange });
    const dial = screen.getByRole("slider");
    await fireEvent.keyDown(dial, { key: "ArrowUp" });
    await fireEvent.pointerDown(dial, { altKey: true, button: 0 });
    expect(onValueChange).toHaveBeenLastCalledWith(50, { reason: "reset" });
  });

  it("drags ten times finer with Shift, without jumping when Shift changes", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(Knob, {
      "aria-label": "Gain",
      defaultValue: 50,
      onValueChange,
      onValueCommitted,
    });
    const dial = screen.getByRole("slider");
    dial.setPointerCapture = vi.fn();
    dial.hasPointerCapture = vi.fn(() => true);
    dial.releasePointerCapture = vi.fn();
    await fireEvent.pointerDown(dial, { button: 0, clientY: 100 });
    expect(dial).toHaveAttribute("data-dragging");
    expect(dial).toHaveFocus();
    // 20px up is a tenth of the 200px sensitivity: 10 units, or 1 with Shift.
    await fireEvent.pointerMove(dial, { clientY: 80, shiftKey: true });
    expect(onValueChange).toHaveBeenLastCalledWith(51, expect.anything());
    await fireEvent.pointerMove(dial, { clientY: 60 });
    expect(onValueChange).toHaveBeenLastCalledWith(61, expect.anything());
    await fireEvent.pointerUp(dial);
    expect(onValueCommitted).toHaveBeenCalledWith(61);
    expect(dial).not.toHaveAttribute("data-dragging");
  });

  it("turns from where it is grabbed when circled, and stops at its ends", async () => {
    const onValueChange = vi.fn();
    render(Knob, {
      "aria-label": "Gain",
      defaultValue: 50,
      dragDirection: "circular",
      onValueChange,
    });
    const dial = circularDial();
    // Grabbed at 3 o'clock, a quarter turn is a third of the 270° arc.
    await fireEvent.pointerDown(dial, { button: 0, clientX: 90, clientY: 50 });
    await fireEvent.pointerMove(dial, { clientX: 50, clientY: 90 });
    expect(onValueChange).toHaveBeenLastCalledWith(83, expect.anything());
    // Past the end, across the gap at the bottom, it stays at the end.
    await fireEvent.pointerMove(dial, { clientX: 10, clientY: 50 });
    expect(onValueChange).toHaveBeenLastCalledWith(100, expect.anything());
    // Turning back moves it straight away.
    await fireEvent.pointerMove(dial, { clientX: 50, clientY: 90 });
    expect(onValueChange).toHaveBeenLastCalledWith(67, expect.anything());
  });

  it("ignores the pointer near the centre of the dial while circling", async () => {
    const onValueChange = vi.fn();
    render(Knob, {
      "aria-label": "Gain",
      defaultValue: 50,
      dragDirection: "circular",
      onValueChange,
    });
    const dial = circularDial();
    await fireEvent.pointerDown(dial, { button: 0, clientX: 90, clientY: 50 });
    await fireEvent.pointerMove(dial, { clientX: 48, clientY: 52 });
    // Leaving the centre picks up from there, without a jump.
    await fireEvent.pointerMove(dial, { clientX: 50, clientY: 10 });
    expect(onValueChange).not.toHaveBeenCalled();
    await fireEvent.pointerMove(dial, { clientX: 90, clientY: 50 });
    expect(onValueChange).toHaveBeenLastCalledWith(83, expect.anything());
  });

  it("edits the value on double-click and returns focus to the dial", async () => {
    const onValueCommitted = vi.fn();
    render(KnobHost, {
      dial: true,
      knob: { defaultValue: 50, onValueCommitted },
      label: "Gain",
      value: true,
    });
    await fireEvent.dblClick(screen.getByText("50"));
    const input = screen.getByRole("textbox", { name: "Value" });
    await fireEvent.input(input, { target: { value: "72" } });
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(onValueCommitted).toHaveBeenLastCalledWith(72);
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(screen.getByText("72")).toBeInTheDocument();
    expect(screen.getByRole("slider")).toHaveFocus();
  });

  it("opens the editor from the label or Enter, and Escape cancels", async () => {
    const onValueCommitted = vi.fn();
    render(KnobHost, {
      dial: true,
      knob: { defaultValue: 50, onValueCommitted },
      label: "Gain",
      value: true,
    });
    await fireEvent.dblClick(screen.getByText("Gain"));
    const input = screen.getByRole("textbox", { name: "Value" });
    await fireEvent.input(input, { target: { value: "10" } });
    await fireEvent.keyDown(input, { key: "Escape" });
    expect(onValueCommitted).not.toHaveBeenCalled();
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "Enter" });
    expect(screen.getByRole("textbox", { name: "Value" })).toHaveValue("50");
  });

  it("draws a numbered scale, lit from the origin to the value", async () => {
    const { container } = render(KnobHost, {
      dial: true,
      knob: { "aria-label": "Volume", defaultValue: 33 },
      scale: { labelEvery: 10, majorEvery: 5, ticks: 100 },
    });
    const ticks = container.querySelectorAll("[data-slot='knob-tick']");
    const labels = container.querySelectorAll("[data-slot='knob-scale-label']");
    expect(ticks).toHaveLength(101);
    expect(container.querySelectorAll("[data-major]")).toHaveLength(21);
    expect([...labels].map((label) => label.textContent)).toEqual([
      "0",
      "10",
      "20",
      "30",
      "40",
      "50",
      "60",
      "70",
      "80",
      "90",
      "100",
    ]);
    expect(container.querySelectorAll("[data-active]")).toHaveLength(34);
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "End" });
    expect(container.querySelectorAll("[data-active]")).toHaveLength(101);
  });

  it("lights a bipolar scale from its centre", () => {
    const { container } = render(KnobHost, {
      dial: true,
      knob: {
        "aria-label": "Gain",
        defaultValue: -12,
        max: 24,
        min: -24,
        origin: 0,
      },
      scale: { labelEvery: 0, ticks: 48 },
    });
    const lit = [
      ...container.querySelectorAll<SVGLineElement>("[data-slot='knob-tick']"),
    ]
      .map((tick, index) =>
        Object.hasOwn(tick.dataset, "active") ? index : null
      )
      .filter((index) => index !== null);
    // -12 dB to 0 dB is ticks 12 to 24 of 48.
    expect(lit).toEqual(Array.from({ length: 13 }, (_, index) => index + 12));
    expect(
      container.querySelectorAll("[data-slot='knob-scale-label']")
    ).toHaveLength(0);
  });

  it("turns the cap's grain with the dot while keeping the lighting fixed", async () => {
    const { container } = render(KnobHost, {
      cap: "default",
      dial: true,
      knob: { "aria-label": "Volume", defaultValue: 50 },
    });
    const dot = () => container.querySelector("[data-slot='knob-cap-dot']");
    const grain = container.querySelector("[data-slot='knob-cap-grain']");
    const face = container.querySelector("[data-slot='knob-cap-face']");
    const faceMarkup = face?.outerHTML;
    expect(face?.namespaceURI).toBe("http://www.w3.org/1999/xhtml");
    expect(grain).toHaveAttribute("transform", "rotate(0 50 50)");
    // At the middle of the arc the dot is straight up.
    expect(Number(dot()?.getAttribute("cx"))).toBeCloseTo(50);
    expect(Number(dot()?.getAttribute("cy"))).toBeLessThan(50);
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "End" });
    expect(Number(dot()?.getAttribute("cx"))).toBeGreaterThan(50);
    expect(Number(dot()?.getAttribute("cy"))).toBeGreaterThan(50);
    expect(grain).toHaveAttribute("transform", "rotate(135 50 50)");
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "Home" });
    expect(grain).toHaveAttribute("transform", "rotate(-135 50 50)");
    expect(face?.outerHTML).toBe(faceMarkup);
  });

  it("marks the mini cap with an engraved line that turns with the value", async () => {
    const { container } = render(KnobHost, {
      cap: "mini",
      dial: true,
      knob: { "aria-label": "Gain", defaultValue: 50 },
    });
    const cap = container.querySelector("[data-slot='knob-cap']");
    const pointer = () =>
      container.querySelector("[data-slot='knob-cap-pointer']");
    const end = (axis: "x" | "y") =>
      Number(pointer()?.getAttribute(`${axis}2`));
    expect(cap).toHaveAttribute("data-variant", "mini");
    expect(container.querySelector("[data-slot='knob-cap-dot']")).toBeNull();
    // At the middle of the arc the line points straight up.
    expect(end("x")).toBeCloseTo(50);
    expect(end("y")).toBeLessThan(50);
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "End" });
    expect(end("x")).toBeGreaterThan(50);
    expect(end("y")).toBeGreaterThan(50);
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "Home" });
    expect(end("x")).toBeLessThan(50);
    expect(end("y")).toBeGreaterThan(50);
  });

  it("clicks on graduations only with clickSound", async () => {
    const shared = createFakeAudioContext();
    audio.context = shared.context;
    onTestFinished(() => {
      audio.context = null;
    });
    spaceClicksApart();
    const { unmount } = render(Knob, {
      "aria-label": "Quiet",
      defaultValue: 50,
    });
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "PageUp" });
    expect(shared.sources).toHaveLength(0);
    unmount();

    // Without a scale it clicks every largeStep: 59 is silent, 60 clicks.
    const { unmount: unmountPlain } = render(Knob, {
      "aria-label": "Volume",
      clickSound: true,
      defaultValue: 58,
    });
    const plain = screen.getByRole("slider");
    await fireEvent.keyDown(plain, { key: "ArrowUp" });
    expect(shared.sources).toHaveLength(0);
    await fireEvent.keyDown(plain, { key: "ArrowUp" });
    expect(shared.sources).toHaveLength(1);
    // Leaving a graduation is silent; reaching the one below clicks.
    await fireEvent.keyDown(plain, { key: "ArrowDown" });
    expect(shared.sources).toHaveLength(1);
    await fireEvent.keyDown(plain, { key: "PageDown" });
    expect(shared.sources).toHaveLength(2);
    unmountPlain();

    // With a scale it clicks on the long ticks, every 5 here.
    render(KnobHost, {
      dial: true,
      knob: { "aria-label": "Volume", clickSound: true, defaultValue: 33 },
      scale: { majorEvery: 5, ticks: 100 },
    });
    const dial = screen.getByRole("slider");
    await fireEvent.keyDown(dial, { key: "ArrowUp" });
    expect(shared.sources).toHaveLength(2);
    await fireEvent.keyDown(dial, { key: "ArrowUp" });
    expect(shared.sources).toHaveLength(3);
  });

  it("leaves audio alone until it clicks", async () => {
    const shared = createFakeAudioContext();
    audio.context = shared.context;
    audio.getSharedAudioContext.mockClear();
    const listen = vi.spyOn(document, "addEventListener");
    spaceClicksApart();
    onTestFinished(() => {
      audio.context = null;
    });
    render(TwoKnobs);
    expect(audio.getSharedAudioContext).not.toHaveBeenCalled();
    expect(shared.fake.addEventListener).not.toHaveBeenCalled();
    // Svelte delegates events on the document; useAudioContext's listeners,
    // which resume audio on a gesture, are the passive ones.
    for (const gesture of ["pointerdown", "keydown", "touchend"]) {
      expect(listen).not.toHaveBeenCalledWith(gesture, expect.anything(), {
        passive: true,
      });
    }

    await fireEvent.keyDown(screen.getByRole("slider", { name: "Volume" }), {
      key: "ArrowUp",
    });
    expect(shared.sources).toHaveLength(1);
    expect(audio.getSharedAudioContext).toHaveBeenCalled();
  });

  it("clicks through the provided audio context", async () => {
    const provided = createFakeAudioContext();
    const shared = createFakeAudioContext();
    audio.context = shared.context;
    onTestFinished(() => {
      audio.context = null;
    });
    spaceClicksApart();
    render(KnobHost, {
      knob: { "aria-label": "Volume", clickSound: true, defaultValue: 59 },
      provided: provided.context,
    });
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowUp" });
    expect(provided.sources).toHaveLength(1);
    expect(provided.sources[0]?.start).toHaveBeenCalledOnce();
    expect(provided.gains[0]?.connect).toHaveBeenCalledWith(
      provided.fake.destination
    );
    expect(shared.sources).toHaveLength(0);
  });

  it("plays a custom click sound in place of its own", async () => {
    const provided = createFakeAudioContext();
    const thud = createClickSound({ tone: { hz: 460 } });
    thud.play({ context: provided.context, when: 0 });
    render(KnobHost, {
      knob: { "aria-label": "Volume", clickSound: thud, defaultValue: 59 },
      provided: provided.context,
    });
    await fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowUp" });
    expect(provided.sources).toHaveLength(2);
    expect(provided.sources[1]?.buffer).toBe(provided.sources[0]?.buffer);
  });

  it("clicks at most every 30 ms", async () => {
    const provided = createFakeAudioContext();
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    onTestFinished(() => {
      now.mockRestore();
    });
    render(KnobHost, {
      knob: {
        "aria-label": "Volume",
        clickSound: createClickSound(),
        defaultValue: 50,
      },
      provided: provided.context,
    });
    const dial = screen.getByRole("slider");
    await fireEvent.keyDown(dial, { key: "PageUp" });
    now.mockReturnValue(10);
    await fireEvent.keyDown(dial, { key: "PageUp" });
    expect(provided.sources).toHaveLength(1);
    now.mockReturnValue(40);
    await fireEvent.keyDown(dial, { key: "PageUp" });
    expect(provided.sources).toHaveLength(2);
  });

  it("reads typed values", () => {
    expect(parseKnobValue("−12 dB")).toBe(-12);
    expect(parseKnobValue("1.2k")).toBe(1200);
    expect(parseKnobValue("gain")).toBeNull();
  });

  it("keeps the knob's drag area on the whole dial under a cap", () => {
    const { container } = render(KnobHost, {
      cap: "default",
      dial: true,
      knob: { "aria-label": "Volume", defaultValue: 50 },
    });
    expect(
      container.querySelector("[data-slot='knob-hit-area']")
    ).toHaveAttribute("r", "50");
  });

  it("the wheel doesn't change a disabled dial", async () => {
    render(Knob, {
      allowWheel: true,
      "aria-label": "Gain",
      defaultValue: 50,
      disabled: true,
    });
    const dial = screen.getByRole("slider");
    dial.focus();
    await fireEvent.wheel(dial, { deltaY: -100 });
    expect(dial).toHaveAttribute("aria-valuenow", "50");
  });

  it("the wheel still turns an enabled dial", async () => {
    render(Knob, { allowWheel: true, "aria-label": "Gain", defaultValue: 50 });
    const dial = screen.getByRole("slider");
    dial.focus();
    await fireEvent.wheel(dial, { deltaY: -100 });
    expect(dial).not.toHaveAttribute("aria-valuenow", "50");
  });

  it("stays put when controlled without an update, and steps from the parent's value", async () => {
    const onValueChange = vi.fn();
    render(Knob, { "aria-label": "Gain", onValueChange, value: 50 });
    const dial = screen.getByRole("slider");
    await fireEvent.keyDown(dial, { key: "ArrowUp" });
    await fireEvent.keyDown(dial, { key: "ArrowUp" });
    expect(dial).toHaveAttribute("aria-valuenow", "50");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([51, 51]);
  });
});

describe("DialProvider", () => {
  it("turns the cap and pointer to the angle of any dial", async () => {
    const { container, rerender } = render(DialHost, {
      angle: 90,
      cap: "default",
      pointer: true,
    });
    const part = (slot: string) =>
      container.querySelector(`[data-slot='${slot}']`);
    const coordinate = (slot: string, name: string) =>
      Number(part(slot)?.getAttribute(name));
    expect(part("knob-cap-grain")).toHaveAttribute(
      "transform",
      "rotate(90 50 50)"
    );
    expect(part("knob-cap")?.namespaceURI).toBe("http://www.w3.org/2000/svg");
    // At 90 degrees both marks point straight right.
    expect(coordinate("knob-cap-dot", "cx")).toBeGreaterThan(50);
    expect(coordinate("knob-cap-dot", "cy")).toBeCloseTo(50);
    expect(coordinate("knob-pointer", "x2")).toBeGreaterThan(50);
    expect(coordinate("knob-pointer", "y2")).toBeCloseTo(50);
    await rerender({ angle: -90 });
    expect(part("knob-cap-grain")).toHaveAttribute(
      "transform",
      "rotate(-90 50 50)"
    );
    expect(coordinate("knob-cap-dot", "cx")).toBeLessThan(50);
    expect(coordinate("knob-pointer", "x2")).toBeLessThan(50);
  });

  it("reports the radius of the bezel each cap variant draws", async () => {
    const onCapRadiusChange = vi.fn();
    const { container, rerender } = render(DialHost, {
      cap: "default",
      onCapRadiusChange,
    });
    const bezelRadius = () =>
      Number(
        container
          .querySelector("[data-slot='knob-cap'] circle[fill$='-bezel)']")
          ?.getAttribute("r")
      );
    expect(onCapRadiusChange).toHaveBeenLastCalledWith(bezelRadius());
    expect(onCapRadiusChange).toHaveBeenLastCalledWith(25.5);
    await rerender({ cap: "mini" });
    expect(onCapRadiusChange).toHaveBeenLastCalledWith(bezelRadius());
    expect(onCapRadiusChange).toHaveBeenLastCalledWith(32);
  });

  it("clears the reported radius when the cap goes away", async () => {
    const onCapRadiusChange = vi.fn();
    const { rerender } = render(DialHost, {
      cap: "default",
      onCapRadiusChange,
    });
    await rerender({ cap: null, pointer: true });
    expect(onCapRadiusChange).toHaveBeenCalledTimes(2);
    expect(onCapRadiusChange).toHaveBeenLastCalledWith(null);
  });

  it("reports once while the dial turns, whatever its callback", async () => {
    const report = vi.fn();
    const { rerender } = render(DialHost, {
      angle: 0,
      cap: "default",
      onCapRadiusChange: (radius: number | null) => report(radius),
    });
    await rerender({
      angle: 90,
      onCapRadiusChange: (radius: number | null) => report(radius),
    });
    expect(report).toHaveBeenCalledTimes(1);
  });

  it("lets a dial keep the reported radius in state", async () => {
    const { container } = render(HuggingDial);
    await Promise.resolve();
    expect(container.querySelector("svg")).toHaveAttribute(
      "data-cap-radius",
      "25.5"
    );
  });

  it("refuses a cap or pointer outside any dial", () => {
    expect(() => render(DialHost, { cap: "default", provider: false })).toThrow(
      "KnobCap must be used inside a dial, like KnobDial."
    );
    expect(() => render(DialHost, { pointer: true, provider: false })).toThrow(
      "KnobPointer must be used inside a dial, like KnobDial."
    );
  });
});
