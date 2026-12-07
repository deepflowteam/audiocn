// Synced from hooks/use-system-audio.ts by svelte/scripts/sync-core.ts. Edit the original.
export type SystemAudioStatus =
  | "idle"
  | "prompting"
  | "active"
  | "no-audio"
  | "denied"
  | "ended"
  | "unsupported";

export interface UseSystemAudioOptions {
  /** Ask for the whole system's audio, not only a tab. Default true. */
  systemAudio?: boolean;
  /** Offer the current tab in the picker. Default false. */
  preferCurrentTab?: boolean;
}

export interface UseSystemAudioResult {
  /** The browser can capture display media at all. */
  isSupported: boolean;
  stream: MediaStream | null;
  status: SystemAudioStatus;
  error: Error | null;
  start: () => Promise<void>;
  stop: () => void;
}

interface DisplayMediaOptions extends DisplayMediaStreamOptions {
  systemAudio?: "include" | "exclude";
  preferCurrentTab?: boolean;
  selfBrowserSurface?: "include" | "exclude";
}

const isDisplayMediaSupported = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.mediaDevices?.getDisplayMedia === "function";

const stopStream = (stream: MediaStream | null) => {
  if (!stream) {
    return;
  }
  for (const track of stream.getTracks()) {
    track.stop();
  }
};

const subscribeNothing = () => () => {
  // Display media support does not change during a visit.
};

const getServerSupport = () => false;

// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.
export { isDisplayMediaSupported, stopStream };
