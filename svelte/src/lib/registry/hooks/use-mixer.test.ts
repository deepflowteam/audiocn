// Ported from the mixer tests in hooks/hooks.test.tsx.
import { describe, expect, it, vi } from "vitest";

import { renderHook } from "./__tests__/render-hook.svelte.js";
import {
  isChannelAudible,
  mixerReducer,
  useMixer,
} from "./use-mixer.svelte.js";
import type { MixerState } from "./use-mixer.svelte.js";

const baseState: MixerState = {
  channels: [
    { gainDb: 0, id: "mic", monitor: false, muted: false, pan: 0, solo: false },
    {
      gainDb: -6,
      id: "music",
      monitor: true,
      muted: false,
      pan: 0,
      solo: false,
    },
  ],
  master: { gainDb: 0, muted: false },
};

describe("mixerReducer", () => {
  it("patches one channel and clamps pan", () => {
    const next = mixerReducer(baseState, {
      id: "mic",
      patch: { pan: 3 },
      type: "channel",
    });
    expect(next.channels[0]?.pan).toBe(1);
    expect(next.channels[1]).toBe(baseState.channels[1]);
  });

  it("solos exclusively when asked", () => {
    const soloed = mixerReducer(baseState, {
      exclusive: false,
      id: "mic",
      solo: true,
      type: "solo",
    });
    const exclusive = mixerReducer(soloed, {
      exclusive: true,
      id: "music",
      solo: true,
      type: "solo",
    });
    expect(exclusive.channels.map((channel) => channel.solo)).toEqual([
      false,
      true,
    ]);
  });

  it("adds and removes channels", () => {
    const added = mixerReducer(baseState, {
      channel: { id: "system" },
      type: "add",
    });
    expect(added.channels.at(-1)).toMatchObject({
      gainDb: 0,
      id: "system",
      muted: false,
    });
    expect(
      mixerReducer(added, { channel: { id: "system" }, type: "add" })
    ).toBe(added);
    expect(
      mixerReducer(added, { id: "mic", type: "remove" }).channels
    ).toHaveLength(2);
  });
});

describe("isChannelAudible", () => {
  it("silences muted channels and channels outside a solo", () => {
    const muted = mixerReducer(baseState, {
      id: "mic",
      patch: { muted: true },
      type: "channel",
    });
    expect(isChannelAudible(muted, "mic")).toBe(false);
    const soloed = mixerReducer(baseState, {
      exclusive: false,
      id: "music",
      solo: true,
      type: "solo",
    });
    expect(isChannelAudible(soloed, "mic")).toBe(false);
    expect(isChannelAudible(soloed, "music")).toBe(true);
  });
});

describe("useMixer", () => {
  it("manages state and reports dimmed channels", () => {
    const { result } = renderHook(() =>
      useMixer(() => ({ channels: [{ id: "a" }, { id: "b" }] }))
    );
    result.setGain("a", -12);
    result.setSolo("b", true);
    expect(result.channel("a")?.gainDb).toBe(-12);
    expect(result.isDimmed("a")).toBe(true);
    expect(result.isAudible("b")).toBe(true);
    result.reset();
    expect(result.channel("a")?.gainDb).toBe(0);
  });

  it("works controlled", () => {
    const onStateChange = vi.fn();
    const { result } = renderHook(() =>
      useMixer(() => ({ onStateChange, state: baseState }))
    );
    result.setMuted("mic", true);
    expect(onStateChange).toHaveBeenCalledWith(
      expect.objectContaining({
        channels: expect.arrayContaining([
          expect.objectContaining({ id: "mic", muted: true }),
        ]),
      })
    );
    expect(result.channel("mic")?.muted).toBe(false);
  });

  it("persists to localStorage", () => {
    const { result } = renderHook(() =>
      useMixer(() => ({ channels: [{ id: "a" }], persistKey: "test-mixer" }))
    );
    result.setGain("a", -3);
    const saved = JSON.parse(
      window.localStorage.getItem("test-mixer") ?? "{}"
    ) as MixerState;
    expect(saved.channels[0]?.gainDb).toBe(-3);
    window.localStorage.removeItem("test-mixer");
  });

  // Upstream runs the second mount under StrictMode; Svelte has no double
  // mount, so this checks the restore itself.
  it("restores saved state without overwriting it", () => {
    const options = { channels: [{ id: "a" }], persistKey: "strict-mixer" };
    const first = renderHook(() => useMixer(() => options));
    first.result.setGain("a", -9);
    first.unmount();

    const { result } = renderHook(() => useMixer(() => options));
    expect(result.channel("a")?.gainDb).toBe(-9);
    const saved = JSON.parse(
      window.localStorage.getItem("strict-mixer") ?? "{}"
    ) as MixerState;
    expect(saved.channels[0]?.gainDb).toBe(-9);
    window.localStorage.removeItem("strict-mixer");
  });

  it("chains several changes made in one tick", () => {
    const { result } = renderHook(() =>
      useMixer(() => ({ channels: [{ id: "a" }, { id: "b" }] }))
    );
    result.setGain("a", -6);
    result.setPan("b", -0.5);
    result.setMasterMuted(true);
    expect(result.channel("a")?.gainDb).toBe(-6);
    expect(result.channel("b")?.pan).toBe(-0.5);
    expect(result.master.muted).toBe(true);
  });
});
