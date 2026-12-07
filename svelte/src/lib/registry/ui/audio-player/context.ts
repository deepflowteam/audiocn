import { createContext } from "svelte";

import type { AudioPlayerController } from "$lib/registry/hooks/use-audio-player.svelte.js";
import { clamp } from "$lib/registry/lib/audio/decibels.js";

export const DEFAULT_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
export const SEEK_STEP = 5;
export const SEEK_LARGE_STEP = 15;
const VOLUME_STEP = 0.05;

export interface AudioPlayerContextValue {
  readonly player: AudioPlayerController;
  readonly onPrevious?: () => void;
  readonly onNext?: () => void;
}

const [getAudioPlayer, setAudioPlayer] =
  createContext<AudioPlayerContextValue>();

export { setAudioPlayer };

export const useAudioPlayerPart = (part: string): AudioPlayerContextValue => {
  try {
    return getAudioPlayer();
  } catch {
    throw new Error(`${part} must be used inside AudioPlayer.`);
  }
};

/** The player controller of the surrounding `AudioPlayer`. */
export const useAudioPlayerContext = (): AudioPlayerController =>
  useAudioPlayerPart("useAudioPlayerContext").player;

export const buttonClass =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-40 [&_svg:not([class*='size-'])]:size-4";

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName));

type ShortcutEvent = Pick<KeyboardEvent, "key" | "shiftKey" | "target">;

const inSliderTarget = (target: HTMLElement) =>
  target.getAttribute("type") === "range" ||
  target.getAttribute("role") === "slider";

/** The player action for a key, or null to let the key through. */
export const shortcutFor = (
  event: ShortcutEvent,
  player: AudioPlayerController
): (() => void) | null => {
  const target = event.target as HTMLElement;
  const seekAmount = event.shiftKey ? SEEK_LARGE_STEP : SEEK_STEP;
  const togglesPlayback = !(target.tagName === "BUTTON" || isEditable(target));
  const sliderKeys = !inSliderTarget(target);
  const actions: Record<string, (() => void) | null> = {
    " ": togglesPlayback ? () => player.toggle() : null,
    ArrowDown: sliderKeys
      ? () => player.setVolume(clamp(player.volume - VOLUME_STEP, 0, 1))
      : null,
    ArrowLeft: sliderKeys
      ? () => player.seek(player.currentTime - seekAmount)
      : null,
    ArrowRight: sliderKeys
      ? () => player.seek(player.currentTime + seekAmount)
      : null,
    ArrowUp: sliderKeys
      ? () => player.setVolume(clamp(player.volume + VOLUME_STEP, 0, 1))
      : null,
    End: () => player.seek(player.duration),
    Home: () => player.seek(0),
    k: togglesPlayback ? () => player.toggle() : null,
    m: () => player.setMuted(!player.muted),
  };
  return actions[event.key] ?? null;
};

/**
 * Base UI's `useRender` state attributes: `true` becomes `data-<key>=""`,
 * other truthy values their string, falsy values nothing.
 */
export const stateAttributes = (
  state: Record<string, boolean | string | undefined>
): Record<string, string> => {
  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(state)) {
    if (value === true) {
      attributes[`data-${key.toLowerCase()}`] = "";
    } else if (value) {
      attributes[`data-${key.toLowerCase()}`] = value.toString();
    }
  }
  return attributes;
};
