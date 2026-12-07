import { createContext } from "svelte";

import type { BallisticsInput } from "$lib/registry/lib/audio/ballistics.js";
import type { MeterZone, Orientation } from "$lib/registry/lib/audio/types.js";

export type AudioSize = "sm" | "default" | "lg";

/**
 * Settings a container (a mixer or channel strip) passes down to the audiocn
 * components inside it. Explicit props on a component always win.
 */
export interface AudioConfig {
  orientation?: Orientation;
  size?: AudioSize;
  disabled?: boolean;
  /** Muted or silenced by another channel's solo: meters render dimmed. */
  dimmed?: boolean;
  minDb?: number;
  maxDb?: number;
  zones?: MeterZone[];
  ballistics?: BallisticsInput;
}

const [getConfig, setConfig] = createContext<() => AudioConfig>();

const EMPTY: AudioConfig = {};

const readParent = (): (() => AudioConfig) => {
  try {
    return getConfig();
  } catch {
    return () => EMPTY;
  }
};

/** A live view of `read()`: every property reads the latest config. */
const view = (read: () => AudioConfig): AudioConfig => ({
  get ballistics() {
    return read().ballistics;
  },
  get dimmed() {
    return read().dimmed;
  },
  get disabled() {
    return read().disabled;
  },
  get maxDb() {
    return read().maxDb;
  },
  get minDb() {
    return read().minDb;
  },
  get orientation() {
    return read().orientation;
  },
  get size() {
    return read().size;
  },
  get zones() {
    return read().zones;
  },
});

/**
 * Merges `value()` over any config from a parent and hands it to every
 * component below the caller. The counterpart of React's
 * `AudioConfigProvider`; `<AudioConfigProvider>` wraps it as a component.
 */
export const setAudioConfig = (value: () => AudioConfig): AudioConfig => {
  const parent = readParent();
  const merged = $derived.by((): AudioConfig => {
    const own = value();
    const inherited = parent();
    return {
      ballistics: own.ballistics ?? inherited.ballistics,
      dimmed: (own.dimmed ?? false) || (inherited.dimmed ?? false),
      disabled: (own.disabled ?? false) || (inherited.disabled ?? false),
      maxDb: own.maxDb ?? inherited.maxDb,
      minDb: own.minDb ?? inherited.minDb,
      orientation: own.orientation ?? inherited.orientation,
      size: own.size ?? inherited.size,
      zones: own.zones ?? inherited.zones,
    };
  });
  const read = () => merged;
  setConfig(read);
  return view(read);
};

/** The config from the nearest mixer or channel strip, or `{}`. Reactive. */
export const useAudioConfig = (): AudioConfig => view(readParent());
