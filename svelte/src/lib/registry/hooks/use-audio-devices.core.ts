// Synced from hooks/use-audio-devices.ts by svelte/scripts/sync-core.ts. Edit the original.
export type AudioDeviceKind = "audioinput" | "audiooutput";

export type AudioPermission = "granted" | "prompt" | "denied" | "unsupported";

export interface AudioDeviceInfo {
  id: string;
  label: string;
  kind: AudioDeviceKind;
  groupId: string;
  isDefault: boolean;
}

export interface UseAudioDevicesOptions {
  /** Which devices to list. Default `audioinput`. */
  kind?: AudioDeviceKind;
}

export interface UseAudioDevicesResult {
  devices: AudioDeviceInfo[];
  permission: AudioPermission;
  isLoading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  /** Asks for microphone access so device labels become readable. */
  requestPermission: () => Promise<boolean>;
}

const DEFAULT_DEVICE_ID = "default";

const fallbackLabel = (kind: AudioDeviceKind, index: number) =>
  `${kind === "audioinput" ? "Microphone" : "Speaker"} ${index + 1}`;

const hasMediaDevices = () =>
  typeof navigator !== "undefined" &&
  Boolean(navigator.mediaDevices?.enumerateDevices);

const toError = (caught: unknown) =>
  caught instanceof Error ? caught : new Error(String(caught));

const subscribeNothing = () => () => {
  // Media device support does not change during a visit.
};

const getServerSupport = () => false;

const listDevices = async (kind: AudioDeviceKind) => {
  const all = await navigator.mediaDevices.enumerateDevices();
  const matching = all.filter((device) => device.kind === kind);
  return {
    devices: matching.map((device, index) => ({
      groupId: device.groupId,
      id: device.deviceId,
      isDefault: device.deviceId === DEFAULT_DEVICE_ID,
      kind,
      label: device.label || fallbackLabel(kind, index),
    })),
    labelled: matching.some((device) => device.label !== ""),
  };
};

const queryMicrophonePermission =
  async (): Promise<PermissionStatus | null> => {
    try {
      return (
        (await navigator.permissions?.query({
          name: "microphone" as PermissionName,
        })) ?? null
      );
    } catch {
      // Some browsers cannot query microphone permission; labels tell us instead.
      return null;
    }
  };

// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.
export { hasMediaDevices, listDevices, queryMicrophonePermission, toError };
