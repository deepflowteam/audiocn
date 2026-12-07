import {
  isDisplayMediaSupported,
  stopStream,
} from "./use-system-audio.core.js";
import type {
  SystemAudioStatus,
  UseSystemAudioOptions,
  UseSystemAudioResult,
} from "./use-system-audio.core.js";

export type {
  SystemAudioStatus,
  UseSystemAudioOptions,
  UseSystemAudioResult,
} from "./use-system-audio.core.js";

interface DisplayMediaOptions extends DisplayMediaStreamOptions {
  systemAudio?: "include" | "exclude";
  preferCurrentTab?: boolean;
  selfBrowserSurface?: "include" | "exclude";
}

/**
 * Captures system or tab audio through the browser's screen-share picker.
 * The user must tick "share audio"; browsers differ in what they allow.
 * Pass the options as a getter: `useSystemAudio(() => ({ systemAudio }))`.
 */
export const useSystemAudio = (
  options: () => UseSystemAudioOptions = () => ({})
): UseSystemAudioResult => {
  // Display media support does not change during a visit; false on the server.
  const isSupported = isDisplayMediaSupported();
  let stream = $state.raw<MediaStream | null>(null);
  let captureStatus = $state<SystemAudioStatus>("idle");
  let failure = $state.raw<Error | null>(null);
  let current: MediaStream | null = null;
  // The picker in flight, so stop() or a newer start() can drop its result.
  let attempt: { cancelled: boolean } | null = null;

  const stop = () => {
    if (attempt) {
      attempt.cancelled = true;
      attempt = null;
    }
    stopStream(current);
    current = null;
    stream = null;
    captureStatus = "idle";
  };

  const start = async () => {
    if (!isDisplayMediaSupported()) {
      captureStatus = "unsupported";
      return;
    }
    if (attempt) {
      attempt.cancelled = true;
    }
    const pending = { cancelled: false };
    attempt = pending;
    stopStream(current);
    current = null;
    stream = null;
    captureStatus = "prompting";
    failure = null;

    const { systemAudio = true, preferCurrentTab = false } = options();
    const displayOptions: DisplayMediaOptions = {
      audio: {
        autoGainControl: false,
        echoCancellation: false,
        noiseSuppression: false,
      },
      preferCurrentTab,
      selfBrowserSurface: "exclude",
      systemAudio: systemAudio ? "include" : "exclude",
      video: true,
    };

    try {
      const display =
        await navigator.mediaDevices.getDisplayMedia(displayOptions);
      if (pending.cancelled) {
        stopStream(display);
        return;
      }
      attempt = null;
      for (const track of display.getVideoTracks()) {
        track.stop();
      }
      const audioTracks = display.getAudioTracks();
      if (audioTracks.length === 0) {
        captureStatus = "no-audio";
        return;
      }
      const audio = new MediaStream(audioTracks);
      for (const track of audioTracks) {
        track.addEventListener(
          "ended",
          () => {
            if (current === audio) {
              current = null;
              stream = null;
              captureStatus = "ended";
            }
          },
          { once: true }
        );
      }
      current = audio;
      stream = audio;
      captureStatus = "active";
    } catch (error) {
      if (pending.cancelled) {
        return;
      }
      attempt = null;
      const denied =
        error instanceof DOMException && error.name === "NotAllowedError";
      captureStatus = denied ? "denied" : "idle";
      failure = error instanceof Error ? error : new Error(String(error));
    }
  };

  // Capture needs a user gesture, so unmounting ends it for good.
  $effect(() => stop);

  return {
    get error() {
      return failure;
    },
    isSupported,
    start,
    get status() {
      return isSupported ? captureStatus : "unsupported";
    },
    stop,
    get stream() {
      return stream;
    },
  };
};
