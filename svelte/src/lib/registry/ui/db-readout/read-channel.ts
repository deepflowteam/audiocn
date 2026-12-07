import { SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
import type { MeterFrame } from "$lib/registry/lib/audio/types.js";

/** The level a readout shows from one frame. */
export const readChannel = (
  frame: MeterFrame,
  measure: "peak" | "rms",
  channel: number | "max"
) => {
  const read = (index: number) => {
    const level = frame.channels[index];
    if (!level) {
      return SILENCE_DB;
    }
    return measure === "rms" ? (level.rmsDb ?? level.peakDb) : level.peakDb;
  };
  if (channel !== "max") {
    return read(channel);
  }
  let loudest = SILENCE_DB;
  for (let index = 0; index < frame.channels.length; index += 1) {
    loudest = Math.max(loudest, read(index));
  }
  return loudest;
};

/**
 * An interval that stops itself once `step` reports nothing left to do, and
 * that `wake` starts again: a readout whose source went quiet costs no timer.
 */
export const createTicker = (step: () => boolean, intervalMs: number) => {
  let timer: ReturnType<typeof setInterval> | null = null;
  const stop = () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
  const wake = () => {
    if (timer === null) {
      timer = setInterval(() => {
        if (!step()) {
          stop();
        }
      }, intervalMs);
    }
  };
  return { stop, wake };
};
