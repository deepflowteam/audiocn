import { untrack } from "svelte";

import {
  buildConstraints,
  canOpenMicrophone,
  statusForError,
  stopStream,
} from "./use-microphone.core.js";
import type {
  MicrophoneStatus,
  UseMicrophoneOptions,
  UseMicrophoneResult,
} from "./use-microphone.core.js";

export type {
  MicrophoneStatus,
  UseMicrophoneOptions,
  UseMicrophoneResult,
} from "./use-microphone.core.js";

interface MicrophoneResult {
  key: string;
  stream: MediaStream | null;
  status: MicrophoneStatus;
  failure: Error | null;
}

interface MicrophoneView {
  stream: MediaStream | null;
  status: MicrophoneStatus;
  error: Error | null;
}

/**
 * Opens a microphone as a `MediaStream`, with browser processing off by
 * default. Pass the options as a getter: `useMicrophone(() => ({ deviceId }))`.
 */
export const useMicrophone = (
  options: () => UseMicrophoneOptions = () => ({})
): UseMicrophoneResult => {
  const enabled = $derived(options().enabled ?? false);
  // start() and stop() override `enabled` until it changes.
  let wanted = $derived(enabled);
  let result = $state.raw<MicrophoneResult | null>(null);

  const key = $derived.by(() => {
    const {
      autoGainControl = false,
      channelCount,
      deviceId,
      echoCancellation = false,
      noiseSuppression = false,
    } = options();
    return JSON.stringify(
      buildConstraints({
        autoGainControl,
        channelCount,
        deviceId,
        echoCancellation,
        noiseSuppression,
      })
    );
  });

  $effect(() => {
    const currentKey = key;
    const open = wanted;
    return untrack(() => {
      if (!(open && canOpenMicrophone())) {
        return;
      }
      let cancelled = false;
      const listeners = new AbortController();
      let acquired: MediaStream | null = null;

      const acquire = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: JSON.parse(currentKey) as MediaTrackConstraints,
          });
          if (cancelled) {
            stopStream(stream);
            return;
          }
          acquired = stream;
          const handleEnded = () => {
            result = {
              failure: null,
              key: currentKey,
              status: "unavailable",
              stream: null,
            };
          };
          for (const track of stream.getAudioTracks()) {
            track.addEventListener("ended", handleEnded, {
              signal: listeners.signal,
            });
          }
          result = { failure: null, key: currentKey, status: "active", stream };
        } catch (error) {
          if (!cancelled) {
            result = {
              failure:
                error instanceof Error ? error : new Error(String(error)),
              key: currentKey,
              status: statusForError(error),
              stream: null,
            };
          }
        }
      };
      acquire();

      return () => {
        cancelled = true;
        listeners.abort();
        stopStream(acquired);
        // The stream is dead now; don't hand it out on the next start.
        if (result?.key === currentKey) {
          result = null;
        }
      };
    });
  });

  const view = $derived.by((): MicrophoneView => {
    if (!wanted) {
      return { error: null, status: "idle", stream: null };
    }
    if (!canOpenMicrophone()) {
      return {
        error: new Error("This browser cannot open a microphone."),
        status: "unavailable",
        stream: null,
      };
    }
    if (result?.key !== key) {
      return { error: null, status: "acquiring", stream: null };
    }
    return {
      error: result.failure,
      status: result.status,
      stream: result.stream,
    };
  });

  return {
    get error() {
      return view.error;
    },
    start: async () => {
      wanted = true;
      await Promise.resolve();
    },
    get status() {
      return view.status;
    },
    stop: () => {
      wanted = false;
    },
    get stream() {
      return view.stream;
    },
  };
};
