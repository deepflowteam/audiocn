// Ported from the sound test in hooks/media-hooks.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeAudioContext } from "../../../test/fake-audio.js";
import { advance, useFakeFrames } from "../../../test/fake-frames.js";
import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useSound } from "./use-sound.svelte.js";

const fakeNode = () => ({ connect: vi.fn(), disconnect: vi.fn() });

describe("useSound", () => {
  beforeEach(() => {
    useFakeFrames();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports progress from the voice, not from props changed mid-play", () => {
    const clock = { now: 0 };
    const context = {
      addEventListener: vi.fn(),
      createBufferSource: () => ({
        ...fakeNode(),
        addEventListener: vi.fn(),
        buffer: null,
        loop: false,
        playbackRate: { value: 1 },
        start: vi.fn(),
        stop: vi.fn(),
      }),
      createGain: () => ({
        ...fakeNode(),
        gain: { setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), value: 1 },
      }),
      get currentTime() {
        return clock.now;
      },
      destination: {},
      removeEventListener: vi.fn(),
      state: "running",
    } as unknown as AudioContext;
    const buffer = { duration: 1 } as AudioBuffer;
    const props = createProps({ loop: true });
    const { result } = renderHook(
      () =>
        useSound(
          () => buffer,
          () => props.current
        ),
      { context }
    );
    const values: number[] = [];
    result.progress.subscribe((value) => values.push(value));

    result.play();
    // The pad switches mode while the looping voice keeps playing.
    props.current = { loop: false };
    clock.now = 1.5;
    advance(20);
    expect(values.at(-1)).toBeCloseTo(0.5);
  });

  it("plays through its gain node and stops every voice on unmount", () => {
    const audio = createFakeAudioContext();
    const buffer = { duration: 2 } as AudioBuffer;
    const { result, unmount } = renderHook(
      () =>
        useSound(
          () => buffer,
          () => ({ interrupt: false, volume: 0.5 })
        ),
      { context: audio.context }
    );
    expect(result.isLoaded).toBe(true);
    expect(result.duration).toBe(2);
    const [output] = audio.gains;
    expect(result.output).toBe(output);
    expect(output?.gain.setValueAtTime).toHaveBeenCalledWith(0.5, 0);
    expect(output?.connect).toHaveBeenCalledWith(audio.fake.destination);

    result.play();
    result.play();
    expect(result.isPlaying).toBe(true);
    expect(audio.sources).toHaveLength(2);
    expect(audio.sources[0]?.connect).toHaveBeenCalledWith(output);

    unmount();
    for (const source of audio.sources) {
      expect(source.stop).toHaveBeenCalled();
    }
    expect(output?.disconnect).toHaveBeenCalledWith(audio.fake.destination);
  });
});
