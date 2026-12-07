// Synced from hooks/use-microphone.ts by svelte/scripts/sync-core.ts. Edit the original.
export type MicrophoneStatus =
  | "idle"
  | "acquiring"
  | "active"
  | "denied"
  | "unavailable"
  | "error";

export interface UseMicrophoneOptions {
  /** The device to open. Omit for the system default. */
  deviceId?: string | null;
  /** Open the microphone as soon as possible. Default false. */
  enabled?: boolean;
  /** Browser echo cancellation. Default false, so meters show the real signal. */
  echoCancellation?: boolean;
  /** Browser noise suppression. Default false. */
  noiseSuppression?: boolean;
  /** Browser automatic gain control. Default false. */
  autoGainControl?: boolean;
  /** Requested channel count. */
  channelCount?: number;
}

export interface UseMicrophoneResult {
  stream: MediaStream | null;
  status: MicrophoneStatus;
  error: Error | null;
  start: () => Promise<void>;
  stop: () => void;
}

interface MicrophoneResult {
  key: string;
  stream: MediaStream | null;
  status: MicrophoneStatus;
  failure: Error | null;
}

const stopStream = (stream: MediaStream | null) => {
  if (!stream) {
    return;
  }
  for (const track of stream.getTracks()) {
    track.stop();
  }
};

const statusForError = (caught: unknown): MicrophoneStatus => {
  if (!(caught instanceof DOMException)) {
    return "error";
  }
  if (caught.name === "NotAllowedError" || caught.name === "SecurityError") {
    return "denied";
  }
  if (
    caught.name === "NotFoundError" ||
    caught.name === "OverconstrainedError"
  ) {
    return "unavailable";
  }
  return "error";
};

const canOpenMicrophone = () =>
  typeof navigator !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia);

const buildConstraints = (
  options: Required<
    Pick<
      UseMicrophoneOptions,
      "autoGainControl" | "echoCancellation" | "noiseSuppression"
    >
  > &
    Pick<UseMicrophoneOptions, "channelCount" | "deviceId">
): MediaTrackConstraints => {
  const constraints: MediaTrackConstraints = {
    autoGainControl: options.autoGainControl,
    echoCancellation: options.echoCancellation,
    noiseSuppression: options.noiseSuppression,
  };
  if (options.deviceId) {
    constraints.deviceId = { exact: options.deviceId };
  }
  if (options.channelCount) {
    constraints.channelCount = options.channelCount;
  }
  return constraints;
};

// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.
export { buildConstraints, canOpenMicrophone, statusForError, stopStream };
