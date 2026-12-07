// Upstream has no test for useWaveformData. These check the peaks and the
// load states.
import { waitFor } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createFakeAudioContext } from "../../../test/fake-audio.js";
import { renderHook } from "./__tests__/render-hook.svelte.js";
import { computePeaks, useWaveformData } from "./use-waveform-data.svelte.js";

const bufferOf = (samples: number[]) =>
  ({
    duration: samples.length / 4,
    getChannelData: () => Float32Array.from(samples),
    length: samples.length,
    numberOfChannels: 1,
  }) as unknown as AudioBuffer;

describe("computePeaks", () => {
  it("keeps the loudest sample per bucket, normalised", () => {
    const peaks = computePeaks(bufferOf([0.1, -0.5, 0.25, 0.2]), 2);
    expect([...peaks]).toEqual([1, 0.5]);
  });
});

describe("useWaveformData", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reduces an AudioBuffer straight away", () => {
    const buffer = bufferOf([0, 1, 0, 0.5]);
    const { result } = renderHook(() =>
      useWaveformData(
        () => buffer,
        () => ({ samples: 2 })
      )
    );
    expect(result.status).toBe("ready");
    expect(result.duration).toBe(1);
    expect([...(result.peaks ?? [])]).toEqual([1, 0.5]);
  });

  it("is idle without a source", () => {
    const { result } = renderHook(() => useWaveformData(() => null));
    expect(result.status).toBe("idle");
    expect(result.peaks).toBeNull();
  });

  it("loads and decodes a URL", async () => {
    const audio = createFakeAudioContext();
    const buffer = bufferOf([0.5, 0.25]);
    Object.assign(audio.fake, {
      decodeAudioData: vi.fn(() => Promise.resolve(buffer)),
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)),
          ok: true,
        })
      )
    );
    const { result } = renderHook(
      () =>
        useWaveformData(
          () => "clip.wav",
          () => ({ samples: 2 })
        ),
      { context: audio.context }
    );
    expect(result.status).toBe("loading");
    await waitFor(() => {
      expect(result.status).toBe("ready");
    });
    expect([...(result.peaks ?? [])]).toEqual([1, 0.5]);
  });

  it("reports a failed load", async () => {
    const audio = createFakeAudioContext();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: false, status: 404 }))
    );
    const { result } = renderHook(() => useWaveformData(() => "missing.wav"), {
      context: audio.context,
    });
    await waitFor(() => {
      expect(result.status).toBe("error");
    });
    expect(result.error?.message).toBe("Could not load missing.wav: 404");
  });
});
