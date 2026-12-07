import { createContext } from "svelte";

import type { Orientation } from "$lib/registry/lib/audio/types.js";

export const FOCUSABLE = "input, button, [tabindex]:not([tabindex='-1'])";
export const STRIP_SELECTOR = "[data-slot='channel-strip']";

export interface MixerContextValue {
  readonly orientation: Orientation;
  readonly titleId: string;
}

const [getMixer, setMixer] = createContext<MixerContextValue>();

export { setMixer };

export const useMixerPart = (part: string): MixerContextValue => {
  try {
    return getMixer();
  } catch {
    throw new Error(`${part} must be used inside Mixer.`);
  }
};

/** The surrounding mixer's layout, for custom parts. */
export const useMixerContext = (): MixerContextValue =>
  useMixerPart("useMixerContext");

/** Focuses the same control on the strip before or after the event's. */
export const focusNeighbour = (
  event: KeyboardEvent & { currentTarget: HTMLElement },
  direction: number
): boolean => {
  const target = event.target as HTMLElement;
  const strip = target.closest<HTMLElement>(STRIP_SELECTOR);
  if (!strip) {
    return false;
  }
  const container = event.currentTarget;
  const strips = [...container.querySelectorAll<HTMLElement>(STRIP_SELECTOR)];
  const neighbour = strips[strips.indexOf(strip) + direction];
  if (!neighbour) {
    return false;
  }
  const slot = target.closest<HTMLElement>("[data-slot]")?.dataset.slot;
  const match = slot
    ? neighbour.querySelector<HTMLElement>(`[data-slot='${slot}']`)
    : null;
  const focusTarget = match?.matches(FOCUSABLE)
    ? match
    : (match?.querySelector<HTMLElement>(FOCUSABLE) ??
      neighbour.querySelector<HTMLElement>(FOCUSABLE));
  if (!focusTarget) {
    return false;
  }
  focusTarget.focus();
  return true;
};
