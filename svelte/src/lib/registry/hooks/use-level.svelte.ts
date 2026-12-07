import { untrack } from "svelte";

import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
import { SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
import type {
  FrameSource,
  MeterFrame,
  MeterZone,
  MeterZoneName,
} from "$lib/registry/lib/audio/types.js";
import { DEFAULT_ZONES, zoneForDb } from "$lib/registry/lib/audio/zones.js";

const DEFAULT_INTERVAL_MS = 250;

export interface UseLevelOptions {
  /** How often the state updates. Default 250 ms. */
  intervalMs?: number;
  /** A channel index, or `max` for the loudest channel. Default `max`. */
  channel?: number | "max";
  /** Zones used for `zone`. */
  zones?: MeterZone[];
  enabled?: boolean;
}

export interface LevelState {
  readonly peakDb: number;
  readonly rmsDb: number | undefined;
  readonly zone: MeterZoneName;
}

const pickChannel = (frame: MeterFrame, channel: number | "max") => {
  if (channel !== "max") {
    return frame.channels[channel];
  }
  let [loudest] = frame.channels;
  for (const level of frame.channels) {
    if (!loudest || level.peakDb > loudest.peakDb) {
      loudest = level;
    }
  }
  return loudest;
};

/**
 * Reads a meter source into reactive state at a low rate. Use it for labels
 * and conditional UI, not for drawing meters. Pass the source and the options
 * as getters so they stay live: `useLevel(() => source, () => ({ channel }))`.
 */
export const useLevel = (
  source: () => FrameSource<MeterFrame> | null | undefined,
  options: () => UseLevelOptions = () => ({})
): LevelState => {
  let latest: MeterFrame | null = null;
  let level = $state.raw<{ peakDb: number; rmsDb: number | undefined }>({
    peakDb: SILENCE_DB,
    rmsDb: undefined,
  });

  const enabled = $derived(options().enabled ?? true);
  const intervalMs = $derived(options().intervalMs ?? DEFAULT_INTERVAL_MS);

  useFrameSource(
    source,
    (frame) => {
      latest = frame;
    },
    { enabled: () => enabled }
  );

  // Reads `channel` when it samples, so an inline option doesn't restart the
  // timer.
  const sample = () => {
    const frame = latest;
    if (!frame) {
      return;
    }
    const picked = pickChannel(frame, options().channel ?? "max");
    const peakDb = picked?.peakDb ?? SILENCE_DB;
    const rmsDb = picked?.rmsDb;
    if (level.peakDb !== peakDb || level.rmsDb !== rmsDb) {
      level = { peakDb, rmsDb };
    }
  };

  $effect(() => {
    const on = enabled;
    const interval = intervalMs;
    return untrack(() => {
      if (!on) {
        return;
      }
      const timer = setInterval(() => {
        sample();
      }, interval);
      return () => {
        clearInterval(timer);
      };
    });
  });

  // Derived from the zones as they are now, so new zones apply even while the
  // level holds still.
  const zone = $derived(
    zoneForDb(level.peakDb, options().zones ?? DEFAULT_ZONES)
  );

  return {
    get peakDb() {
      return level.peakDb;
    },
    get rmsDb() {
      return level.rmsDb;
    },
    get zone() {
      return zone;
    },
  };
};
