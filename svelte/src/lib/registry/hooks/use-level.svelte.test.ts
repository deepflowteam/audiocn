// Ported from the useLevel cases of hooks/hooks.test.tsx.
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
import type { MeterFrame } from "$lib/registry/lib/audio/types.js";
import { advance, useFakeFrames } from "../../../test/fake-frames.js";

import { useLevel } from "./use-level.svelte.js";
import type { LevelState, UseLevelOptions } from "./use-level.svelte.js";

/** Runs the hook in an effect root, as a component would. */
const renderLevel = (
  source: ReturnType<typeof createFrameEmitter<MeterFrame>>,
  options: () => UseLevelOptions
) => {
  let level: LevelState | null = null;
  const destroy = $effect.root(() => {
    level = useLevel(() => source, options);
  });
  flushSync();
  if (!level) {
    throw new Error("useLevel did not run.");
  }
  return { destroy, level: level as LevelState };
};

const snapshot = (level: LevelState) => ({
  peakDb: level.peakDb,
  rmsDb: level.rmsDb,
  zone: level.zone,
});

describe("useLevel", () => {
  beforeEach(() => {
    useFakeFrames();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("samples a source at its interval", () => {
    const emitter = createFrameEmitter<MeterFrame>();
    const { destroy, level } = renderLevel(emitter, () => ({
      intervalMs: 100,
    }));
    emitter.emit({ channels: [{ peakDb: -6, rmsDb: -12 }] });
    advance(120);
    expect(snapshot(level)).toEqual({ peakDb: -6, rmsDb: -12, zone: "clip" });
    destroy();
  });

  it("keeps sampling while its caller updates with inline zones", () => {
    const emitter = createFrameEmitter<MeterFrame>();
    let updates = $state(0);
    // A new zones array on every update, as an inline option would be.
    const { destroy, level } = renderLevel(emitter, () => ({
      intervalMs: 250,
      zones: [{ fromDb: Number.NEGATIVE_INFINITY + updates, zone: "ok" }],
    }));
    emitter.emit({ channels: [{ peakDb: -6, rmsDb: -12 }] });
    // Small steps, so each update lands between timer ticks.
    for (let step = 0; step < 6; step += 1) {
      advance(50);
      updates += 1;
      flushSync();
    }
    expect(level.peakDb).toBe(-6);
    expect(level.zone).toBe("ok");
    destroy();
  });

  it("picks a channel and stops when disabled", () => {
    const emitter = createFrameEmitter<MeterFrame>();
    let enabled = $state(true);
    const { destroy, level } = renderLevel(emitter, () => ({
      channel: 1,
      enabled,
      intervalMs: 100,
    }));
    emitter.emit({ channels: [{ peakDb: -6 }, { peakDb: -30 }] });
    advance(120);
    expect(level.peakDb).toBe(-30);
    enabled = false;
    flushSync();
    expect(vi.getTimerCount()).toBe(0);
    destroy();
  });
});
