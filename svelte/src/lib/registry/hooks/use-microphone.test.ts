// Ported from the microphone tests in hooks/hooks.test.tsx and
// hooks/media-hooks.test.tsx.
import { waitFor } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useMicrophone } from "./use-microphone.svelte.js";
import type { UseMicrophoneOptions } from "./use-microphone.svelte.js";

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

describe("useMicrophone", () => {
  it("opens the device with processing off and stops it", async () => {
    const { stream, track } = fakeStream();
    const getUserMedia = vi.fn(() => Promise.resolve(stream));
    setMediaDevices({ getUserMedia });
    const { result, unmount } = renderHook(() =>
      useMicrophone(() => ({ deviceId: "usb", enabled: true }))
    );
    await waitFor(() => {
      expect(result.status).toBe("active");
    });
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: {
        autoGainControl: false,
        deviceId: { exact: "usb" },
        echoCancellation: false,
        noiseSuppression: false,
      },
    });
    unmount();
    expect(track.stop).toHaveBeenCalled();
  });

  it("doesn't hand out the stopped stream when started again", async () => {
    const first = fakeStream();
    const getUserMedia = vi.fn(() => Promise.resolve(first.stream));
    setMediaDevices({ getUserMedia });
    const { result } = renderHook(() =>
      useMicrophone(() => ({ enabled: true }))
    );
    await waitFor(() => {
      expect(result.status).toBe("active");
    });

    result.stop();
    flushSync();
    expect(first.track.stop).toHaveBeenCalled();

    const second = Promise.withResolvers<MediaStream>();
    getUserMedia.mockImplementation(() => second.promise);
    await result.start();
    flushSync();
    expect(result.status).toBe("acquiring");
    expect(result.stream).toBeNull();
  });

  it("drops a manual stop when `enabled` changes", async () => {
    const { stream } = fakeStream();
    setMediaDevices({ getUserMedia: vi.fn(() => Promise.resolve(stream)) });
    const props = createProps<UseMicrophoneOptions>({ enabled: true });
    const { result } = renderHook(() => useMicrophone(() => props.current));
    result.stop();
    flushSync();
    expect(result.status).toBe("idle");
    props.current = { enabled: false };
    props.current = { enabled: true };
    await waitFor(() => {
      expect(result.status).toBe("active");
    });
  });

  it("reports a refused permission as denied", async () => {
    setMediaDevices({
      getUserMedia: vi.fn(() =>
        Promise.reject(new DOMException("No", "NotAllowedError"))
      ),
    });
    const { result } = renderHook(() =>
      useMicrophone(() => ({ enabled: true }))
    );
    await waitFor(() => {
      expect(result.status).toBe("denied");
    });
    expect(result.error).not.toBeNull();
  });
});
