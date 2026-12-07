import { createContext } from "svelte";

export const NONE_VALUE = "__none__";

export type AudioDeviceStatus =
  "available" | "unavailable" | "permission-required";

export interface AudioDevice {
  id: string;
  label: string;
  isDefault?: boolean;
  status?: AudioDeviceStatus;
  description?: string;
}

export type AudioDevicePermission = "granted" | "prompt" | "denied";

export interface DeviceItem {
  value: string;
  label: string;
  device?: AudioDevice;
  missing?: boolean;
  none?: boolean;
}

export interface AudioDeviceSelectContextValue {
  readonly items: DeviceItem[];
  readonly loading: boolean;
  readonly permission: AudioDevicePermission;
  readonly missing: boolean;
  /** The selected item's value, `NONE_VALUE` for "None", or null. */
  readonly selected: string | null;
  readonly onRequestPermission?: () => void;
}

const [getAudioDeviceSelect, setAudioDeviceSelect] =
  createContext<AudioDeviceSelectContextValue>();

export { setAudioDeviceSelect };

export const useAudioDeviceSelect = (
  part: string
): AudioDeviceSelectContextValue => {
  try {
    return getAudioDeviceSelect();
  } catch {
    throw new Error(`${part} must be used inside AudioDeviceSelect.`);
  }
};
