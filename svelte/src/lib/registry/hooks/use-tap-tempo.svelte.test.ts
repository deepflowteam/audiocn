// Ported from hooks/use-tap-tempo.test.ts. The `.svelte.test.ts` name lets
// the test hold the hook's options in runes, in place of `renderHook`.
import { flushSync } from "svelte";
import { afterEach, expect, it, vi } from "vitest";

import { useTapTempo } from "./use-tap-tempo.svelte.js";
import type { TapTempo, UseTapTempoOptions } from "./use-tap-tempo.svelte.js";

let cleanup: (() => void) | null = null;

/** Runs the hook in an effect root, as a component would. */
const renderHook = (options: () => UseTapTempoOptions = () => ({})) => {
  let result: TapTempo | undefined;
  cleanup = $effect.root(() => {
    result = useTapTempo(options);
  });
  flushSync();
  if (!result) {
    throw new Error("The hook did not run.");
  }
  return result;
};

const tapAt = (tap: () => void, time: number) => {
  vi.spyOn(performance, "now").mockReturnValue(time);
  tap();
};

afterEach(() => {
  cleanup?.();
  cleanup = null;
  vi.restoreAllMocks();
});

it("normalizes default, controlled, edited and tapped values to whole BPM", () => {
  const onValueChange = vi.fn();
  let value = $state<number>();
  const result = renderHook(() => ({
    defaultValue: 90.6,
    onValueChange,
    value,
  }));
  expect(result.value).toBe(91);
  result.setValue(123.4);
  expect(result.value).toBe(123);
  expect(onValueChange).toHaveBeenLastCalledWith(123, { reason: "input" });
  tapAt(result.tap, 0);
  tapAt(result.tap, 487);
  expect(result.value).toBe(123);
  value = 96.7;
  expect(result.value).toBe(97);
});

it("keeps normalized BPM inside fractional bounds", () => {
  const result = renderHook(() => ({ max: 180.5, min: 60.5 }));
  result.setValue(30);
  expect(result.value).toBe(61);
  result.setValue(200);
  expect(result.value).toBe(180);
});

it("reports every distinct edit in a batch, including returning to the original value", () => {
  const onValueChange = vi.fn();
  const result = renderHook(() => ({ onValueChange }));
  result.setValue(100);
  result.setValue(100);
  result.setValue(120);
  expect(result.value).toBe(120);
  expect(onValueChange.mock.calls).toEqual([
    [100, { reason: "input" }],
    [120, { reason: "input" }],
  ]);
});

it("reports repeated controlled edits without requiring the parent to rerender", () => {
  const onValueChange = vi.fn();
  const result = renderHook(() => ({ onValueChange, value: 90 }));
  result.setValue(100);
  expect(result.value).toBe(90);
  result.setValue(100);
  expect(result.value).toBe(90);
  expect(onValueChange).toHaveBeenCalledTimes(2);
  expect(onValueChange).toHaveBeenLastCalledWith(100, { reason: "input" });
});

it("compares controlled edits against the authoritative value after a rejected edit", () => {
  const onValueChange = vi.fn();
  const result = renderHook(() => ({ onValueChange, value: 90 }));
  result.setValue(100);
  result.setValue(90);
  expect(result.value).toBe(90);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(100, {
    reason: "input",
  });
});

it("measures high tempos without a component or provider", () => {
  const result = renderHook();
  tapAt(result.tap, 0);
  expect(result.value).toBe(120);
  tapAt(result.tap, 150);
  expect(result.value).toBe(400);
  expect(result.tapCount).toBe(2);
});

it("counts accepted taps for feedback even when BPM does not change", () => {
  const result = renderHook();
  tapAt(result.tap, 0);
  tapAt(result.tap, 40);
  expect(result.tapCount).toBe(1);
  tapAt(result.tap, 500);
  expect(result.value).toBe(120);
  expect(result.tapCount).toBe(2);
  tapAt(result.tap, 1000);
  expect(result.value).toBe(120);
  expect(result.tapCount).toBe(3);
});

it("resets history on edits and clamps values to the default maximum", () => {
  const result = renderHook();
  tapAt(result.tap, 0);
  result.setValue(750);
  expect(result.value).toBe(600);
  tapAt(result.tap, 600);
  expect(result.value).toBe(600);
  tapAt(result.tap, 1200);
  expect(result.value).toBe(100);
  result.resetTaps();
  tapAt(result.tap, 1700);
  expect(result.value).toBe(100);
});

it("starts a new measurement when it is disabled and enabled again", () => {
  let disabled = $state(false);
  const result = renderHook(() => ({ disabled }));
  tapAt(result.tap, 0);
  disabled = true;
  flushSync();
  tapAt(result.tap, 300);
  expect(result.tapCount).toBe(1);
  disabled = false;
  flushSync();
  tapAt(result.tap, 600);
  expect(result.value).toBe(120);
  tapAt(result.tap, 1200);
  expect(result.value).toBe(100);
});
