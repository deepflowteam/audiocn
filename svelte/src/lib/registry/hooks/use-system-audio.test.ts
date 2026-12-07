// Ported from the system audio tests in hooks/media-hooks.test.tsx.
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderHook } from "./__tests__/render-hook.svelte.js";
import { useSystemAudio } from "./use-system-audio.svelte.js";

const fakeStream = () => {
  const track = { addEventListener: vi.fn(), stop: vi.fn() };
  const stream = {
    getAudioTracks: () => [track],
    getTracks: () => [track],
    getVideoTracks: () => [],
  } as unknown as MediaStream;
  return { stream, track };
};

const setMediaDevices = (devices: Partial<MediaDevices>) => {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      ...devices,
    },
  });
};

describe("useSystemAudio", () => {
  beforeEach(() => {
    // jsdom has no MediaStream; the hook wraps the picked audio tracks in one.
    vi.stubGlobal(
      "MediaStream",
      class {
        readonly tracks: MediaStreamTrack[];
        constructor(tracks: MediaStreamTrack[]) {
          this.tracks = tracks;
        }
        getTracks() {
          return this.tracks;
        }
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("drops a capture that arrives after stop()", async () => {
    const picked = Promise.withResolvers<MediaStream>();
    setMediaDevices({ getDisplayMedia: vi.fn(() => picked.promise) });
    const { stream, track } = fakeStream();
    const { result } = renderHook(() => useSystemAudio());

    const started = result.start();
    flushSync();
    expect(result.status).toBe("prompting");
    result.stop();
    flushSync();
    picked.resolve(stream);
    await started;
    flushSync();

    expect(track.stop).toHaveBeenCalled();
    expect(result.status).toBe("idle");
    expect(result.stream).toBeNull();
  });

  // Upstream checks an Activity hide; Svelte has no <Activity>, so this
  // checks the same cleanup on unmount.
  it("ends the capture on unmount", async () => {
    const { stream, track } = fakeStream();
    setMediaDevices({ getDisplayMedia: vi.fn(() => Promise.resolve(stream)) });
    const { result, unmount } = renderHook(() => useSystemAudio());
    await result.start();
    flushSync();
    expect(result.status).toBe("active");

    unmount();
    expect(track.stop).toHaveBeenCalled();
    expect(result.status).toBe("idle");
    expect(result.stream).toBeNull();
  });

  it("reports a picker without audio", async () => {
    const { stream } = fakeStream();
    const silent = {
      ...stream,
      getAudioTracks: () => [],
    } as unknown as MediaStream;
    setMediaDevices({ getDisplayMedia: vi.fn(() => Promise.resolve(silent)) });
    const { result } = renderHook(() => useSystemAudio());
    await result.start();
    flushSync();
    expect(result.status).toBe("no-audio");
  });
});
