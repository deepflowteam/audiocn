import { untrack } from "svelte";

import {
  hasMediaDevices,
  listDevices,
  queryMicrophonePermission,
  toError,
} from "./use-audio-devices.core.js";
import type {
  AudioDeviceInfo,
  AudioPermission,
  UseAudioDevicesOptions,
  UseAudioDevicesResult,
} from "./use-audio-devices.core.js";

export type {
  AudioDeviceInfo,
  AudioDeviceKind,
  AudioPermission,
  UseAudioDevicesOptions,
  UseAudioDevicesResult,
} from "./use-audio-devices.core.js";

/**
 * Lists audio devices and keeps the list current as devices come and go.
 * Pass the options as a getter: `useAudioDevices(() => ({ kind }))`.
 */
export const useAudioDevices = (
  options: () => UseAudioDevicesOptions = () => ({})
): UseAudioDevicesResult => {
  // Media device support does not change during a visit; false on the server.
  const supported = hasMediaDevices();
  const kind = $derived(options().kind ?? "audioinput");
  let devices = $state.raw<AudioDeviceInfo[]>([]);
  let permissionState = $state<AudioPermission>("prompt");
  let loaded = $state(false);
  let failure = $state.raw<Error | null>(null);

  const refresh = async () => {
    if (!hasMediaDevices()) {
      return;
    }
    try {
      const result = await listDevices(kind);
      if (result.labelled) {
        permissionState = "granted";
      }
      devices = result.devices;
      failure = null;
    } catch (error) {
      failure = toError(error);
    }
    loaded = true;
  };

  const requestPermission = async () => {
    if (!hasMediaDevices()) {
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const track of stream.getTracks()) {
        track.stop();
      }
      permissionState = "granted";
      await refresh();
      return true;
    } catch (error) {
      const denied =
        error instanceof DOMException && error.name === "NotAllowedError";
      permissionState = denied ? "denied" : "prompt";
      failure = toError(error);
      return false;
    }
  };

  // Re-lists and re-watches when `kind` changes, as React's `refresh` does.
  $effect(() => {
    void kind;
    return untrack(() => {
      if (!hasMediaDevices()) {
        return;
      }
      let disposed = false;
      const listeners = new AbortController();
      const watch = async () => {
        await refresh();
        const status = await queryMicrophonePermission();
        if (!status || disposed) {
          return;
        }
        permissionState = status.state;
        status.addEventListener(
          "change",
          () => {
            permissionState = status.state;
            refresh();
          },
          { signal: listeners.signal }
        );
      };
      navigator.mediaDevices.addEventListener(
        "devicechange",
        () => {
          refresh();
        },
        { signal: listeners.signal }
      );
      watch();

      return () => {
        disposed = true;
        listeners.abort();
      };
    });
  });

  return {
    get devices() {
      return devices;
    },
    get error() {
      return failure;
    },
    get isLoading() {
      return supported && !loaded;
    },
    get permission() {
      return supported ? permissionState : "unsupported";
    },
    refresh,
    requestPermission,
  };
};
