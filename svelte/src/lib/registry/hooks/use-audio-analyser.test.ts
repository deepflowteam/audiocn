// Upstream has no hook test for useAudioAnalyser; createAnalyserTap is
// covered by history-timing.test.ts. These check the Svelte wiring.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeAudioContext } from "../../../test/fake-audio.js";
import { advance, useFakeFrames } from "../../../test/fake-frames.js";
import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useAudioAnalyser } from "./use-audio-analyser.svelte.js";
import type {
  AnalyserInput,
  AudioAnalyserOptions,
} from "./use-audio-analyser.svelte.js";

describe("useAudioAnalyser", () => {
  beforeEach(() => {
    useFakeFrames();
    vi.stubGlobal("MediaStream", class {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("is idle without an input and keeps its sources across inputs", () => {
    const audio = createFakeAudioContext();
    const input = createProps<AnalyserInput>(null);
    const { result } = renderHook(() => useAudioAnalyser(() => input.current), {
      context: audio.context,
    });
    expect(result.status).toBe("idle");
    const { meter, visual } = result;
    const frames = vi.fn();
    meter.subscribe(frames);

    input.current = new MediaStream();
    expect(result.status).toBe("running");
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledTimes(1);
    advance(32);
    expect(frames).toHaveBeenCalled();

    input.current = new MediaStream();
    expect(result.meter).toBe(meter);
    expect(result.visual).toBe(visual);
    const [first, second] = audio.fake.createMediaStreamSource.mock.results;
    expect(first?.value.disconnect).toHaveBeenCalled();
    expect(second?.value.connect).toHaveBeenCalled();
  });

  it("releases the analysis when disabled and on unmount", () => {
    const audio = createFakeAudioContext();
    const stream = new MediaStream();
    const options = createProps<AudioAnalyserOptions>({ enabled: true });
    const { result, unmount } = renderHook(
      () =>
        useAudioAnalyser(
          () => stream,
          () => options.current
        ),
      { context: audio.context }
    );
    const source = audio.fake.createMediaStreamSource.mock.results[0]?.value;
    options.current = { enabled: false };
    expect(source.disconnect).toHaveBeenCalled();
    expect(result.status).toBe("idle");

    options.current = { bands: 16, enabled: true };
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledTimes(2);
    const rebuilt = audio.fake.createMediaStreamSource.mock.results[1]?.value;
    unmount();
    expect(rebuilt.disconnect).toHaveBeenCalled();
  });
});
