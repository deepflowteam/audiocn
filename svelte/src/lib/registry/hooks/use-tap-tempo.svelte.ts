import { clamp } from "$lib/registry/lib/audio/decibels.js";

const MAX_TAPS = 5;
const MIN_TAP_INTERVAL = 80;
const MINUTE_MS = 60_000;

export interface TempoChangeDetails {
  reason: "input" | "keyboard" | "tap";
  event?: Event;
}

export interface UseTapTempoOptions {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, details: TempoChangeDetails) => void;
  onValueCommitted?: (value: number) => void;
  min?: number;
  max?: number;
  tapTimeout?: number;
  disabled?: boolean;
  readOnly?: boolean;
}

export interface TapTempo {
  readonly value: number;
  readonly tapCount: number;
  tap: (event?: Event) => void;
  setValue: (value: number, details?: TempoChangeDetails) => void;
  resetTaps: () => void;
}

/**
 * Tap tempo with a four-interval average and a two-second idle reset. Pass
 * the options as a getter so they stay live:
 * `useTapTempo(() => ({ value, onValueChange }))`.
 */
export const useTapTempo = (
  options: () => UseTapTempoOptions = () => ({})
): TapTempo => {
  const min = $derived(Math.ceil(options().min ?? 30));
  const max = $derived(Math.floor(options().max ?? 600));
  const tapTimeout = $derived(options().tapTimeout ?? 2000);
  const disabled = $derived(options().disabled ?? false);
  const readOnly = $derived(options().readOnly ?? false);

  let uncontrolled = $state(options().defaultValue ?? 120);
  let tapCount = $state(0);

  const value = $derived(
    clamp(Math.round(options().value ?? uncontrolled), min, max)
  );

  const taps: number[] = [];

  const resetTaps = () => {
    taps.length = 0;
  };

  // New bounds, a new timeout or a change of state start a new measurement,
  // as React's memoised measurement does.
  $effect.pre(() => {
    void [disabled, readOnly, min, max, tapTimeout];
    resetTaps();
  });

  const measure = (now: number): { value: number | null } | null => {
    if (disabled || readOnly) {
      return null;
    }

    const previous = taps.at(-1);

    if (previous !== undefined) {
      const interval = now - previous;

      if (interval >= 0 && interval < MIN_TAP_INTERVAL) {
        return null;
      }

      if (interval > tapTimeout || interval < 0) {
        taps.length = 0;
      }
    }

    taps.push(now);

    if (taps.length > MAX_TAPS) {
      taps.shift();
    }

    const [first] = taps;

    if (first === undefined || taps.length < 2) {
      return { value: null };
    }

    const bpm = (MINUTE_MS * (taps.length - 1)) / (now - first);

    return {
      value: clamp(Math.round(bpm), min, max),
    };
  };

  const change = (next: number, details: TempoChangeDetails) => {
    if (disabled || readOnly || !Number.isFinite(next)) {
      return;
    }

    const bounded = clamp(Math.round(next), min, max);

    // Controlled edits are proposals; only the parent can accept a new value.
    if (bounded === value) {
      return;
    }

    if (options().value === undefined) {
      uncontrolled = bounded;
    }

    options().onValueChange?.(bounded, details);
  };

  const tap = (event?: Event) => {
    const result = measure(performance.now());

    if (result === null) {
      return;
    }

    tapCount += 1;
    const { value: next } = result;

    if (next === null) {
      return;
    }

    change(next, { event, reason: "tap" });
    options().onValueCommitted?.(next);
  };

  const setValue = (next: number, details?: TempoChangeDetails) => {
    resetTaps();
    change(next, details ?? { reason: "input" });
  };

  return {
    resetTaps,
    setValue,
    tap,
    get tapCount() {
      return tapCount;
    },
    get value() {
      return value;
    },
  };
};
