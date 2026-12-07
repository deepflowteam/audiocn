// Ported from the device tests in hooks/hooks.test.tsx.
import { waitFor } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useAudioDevices } from "./use-audio-devices.svelte.js";
import type { AudioDeviceKind } from "./use-audio-devices.svelte.js";

const enumerateDevices = vi.fn(() =>
  Promise.resolve([
    {
      deviceId: "default",
      groupId: "g",
      kind: "audioinput",
      label: "Default - Built-in",
    },
    { deviceId: "usb", groupId: "u", kind: "audioinput", label: "USB mic" },
    { deviceId: "cam", groupId: "c", kind: "videoinput", label: "Camera" },
    { deviceId: "out", groupId: "o", kind: "audiooutput", label: "" },
  ])
);

describe("useAudioDevices", () => {
  beforeEach(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        addEventListener: vi.fn(),
        enumerateDevices,
        getUserMedia: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
  });

  it("lists audio inputs and marks the default", async () => {
    const { result } = renderHook(() => useAudioDevices());
    await waitFor(() => {
      expect(result.devices).toHaveLength(2);
    });
    expect(result.devices[0]).toMatchObject({
      id: "default",
      isDefault: true,
    });
    expect(result.permission).toBe("granted");
    expect(result.isLoading).toBe(false);
  });

  it("lists another kind when the option changes, with fallback labels", async () => {
    const props = createProps<{ kind: AudioDeviceKind }>({
      kind: "audioinput",
    });
    const { result } = renderHook(() => useAudioDevices(() => props.current));
    await waitFor(() => {
      expect(result.devices).toHaveLength(2);
    });
    props.current = { kind: "audiooutput" };
    await waitFor(() => {
      expect(result.devices).toEqual([
        {
          groupId: "o",
          id: "out",
          isDefault: false,
          kind: "audiooutput",
          label: "Speaker 1",
        },
      ]);
    });
  });

  it("stops watching for device changes on unmount", () => {
    const { unmount } = renderHook(() => useAudioDevices());
    const [[, , options]] = vi.mocked(navigator.mediaDevices.addEventListener)
      .mock.calls as unknown as [[string, () => void, { signal: AbortSignal }]];
    expect(options.signal.aborted).toBe(false);
    unmount();
    expect(options.signal.aborted).toBe(true);
  });
});
