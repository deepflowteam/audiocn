// Ported from the audio player tests in hooks/media-hooks.test.tsx.
import { cleanup } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useAudioPlayer } from "./use-audio-player.svelte.js";
import type { UseAudioPlayerOptions } from "./use-audio-player.svelte.js";

const renderPlayer = (initial: UseAudioPlayerOptions) => {
  const props = createProps(initial);
  const view = renderHook(() => useAudioPlayer(() => props.current));
  return { props, ...view };
};

describe("useAudioPlayer", () => {
  let load: ReturnType<typeof vi.spyOn>;
  let pause: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    load = vi
      .spyOn(HTMLMediaElement.prototype, "load")
      .mockImplementation(() => {
        // jsdom has no media pipeline.
      });
    pause = vi
      .spyOn(HTMLMediaElement.prototype, "pause")
      .mockImplementation(() => {
        // jsdom has no media pipeline.
      });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  });

  afterEach(() => {
    // Unmount (which pauses) while jsdom's media methods are still mocked.
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps a volume set imperatively when another prop changes", () => {
    const { props, result } = renderPlayer({ muted: false, src: "a.mp3" });
    result.setVolume(0.3);
    props.current = { muted: true, src: "a.mp3" };
    expect(result.element?.volume).toBeCloseTo(0.3);
    expect(result.element?.muted).toBe(true);
  });

  it("doesn't reload the track when autoPlay or preload changes", () => {
    const { props } = renderPlayer({ autoPlay: false, src: "a.mp3" });
    const loads = load.mock.calls.length;
    props.current = { autoPlay: true, src: "a.mp3" };
    props.current = { autoPlay: true, preload: "auto", src: "a.mp3" };
    expect(load.mock.calls.length).toBe(loads);
  });

  it("stops the old track when the source is cleared", () => {
    const { props, result } = renderPlayer({ src: "a.mp3" });
    const loads = load.mock.calls.length;
    props.current = {};
    expect(result.element?.hasAttribute("src")).toBe(false);
    expect(load.mock.calls.length).toBe(loads + 1);
  });

  // Upstream checks an Activity hide and show; Svelte has no <Activity>, so
  // this checks the pause on unmount, without a reload.
  it("pauses on unmount", () => {
    const { result, unmount } = renderPlayer({ src: "a.mp3" });
    result.element?.dispatchEvent(new Event("playing"));
    flushSync();
    expect(result.status).toBe("playing");
    expect(result.playing).toBe(true);
    const loads = load.mock.calls.length;

    unmount();
    expect(pause).toHaveBeenCalled();
    expect(load.mock.calls.length).toBe(loads);
  });

  it("follows the element's events and calls back", () => {
    const onPlay = vi.fn();
    const onEnded = vi.fn();
    const { result } = renderPlayer({ onEnded, onPlay, src: "a.mp3" });
    const element = result.element as HTMLAudioElement;
    element.dispatchEvent(new Event("loadstart"));
    flushSync();
    expect(result.status).toBe("loading");
    element.dispatchEvent(new Event("canplay"));
    flushSync();
    expect(result.status).toBe("ready");
    element.dispatchEvent(new Event("playing"));
    element.dispatchEvent(new Event("ended"));
    flushSync();
    expect(result.status).toBe("ended");
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(onEnded).toHaveBeenCalledTimes(1);
  });

  it("is idle without a source, and setLoop overrides the option", () => {
    const { result } = renderPlayer({ loop: false });
    expect(result.status).toBe("idle");
    result.setLoop(true);
    flushSync();
    expect(result.loop).toBe(true);
    expect(result.element?.loop).toBe(true);
  });
});
