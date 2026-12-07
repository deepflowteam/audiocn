<script lang="ts" module>
  import type { Snippet } from "svelte";

  import type { AudioDevice, AudioDevicePermission } from "./context.js";

  export interface AudioDeviceSelectProps {
    devices: AudioDevice[];
    /** The selected device id. `null` is no selection, or "None" with `allowNone`. */
    value?: string | null;
    defaultValue?: string | null;
    onValueChange?: (id: string | null) => void;
    /** Adds a "None" item. Default false. */
    allowNone?: boolean;
    /** Default "None". */
    noneLabel?: string;
    /** Shows "Finding devices…". Default false. */
    loading?: boolean;
    /** Microphone permission. Default `granted`. */
    permission?: AudioDevicePermission;
    onRequestPermission?: () => void;
    disabled?: boolean;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import * as Select from "$lib/registry/ui/select/index.js";

  import AudioDeviceSelectContent from "./audio-device-select-content.svelte";
  import AudioDeviceSelectTrigger from "./audio-device-select-trigger.svelte";
  import AudioDeviceSelectValue from "./audio-device-select-value.svelte";
  import { NONE_VALUE, setAudioDeviceSelect } from "./context.js";
  import type { DeviceItem } from "./context.js";

  let {
    devices,
    value: valueProp,
    defaultValue = null,
    onValueChange,
    allowNone = false,
    noneLabel = "None",
    loading = false,
    permission = "granted",
    onRequestPermission,
    disabled,
    children,
  }: AudioDeviceSelectProps = $props();

  // svelte-ignore state_referenced_locally
  let uncontrolled = $state<string | null>(defaultValue);
  const value = $derived(valueProp === undefined ? uncontrolled : valueProp);
  // Labels of every device seen so far, so a disconnected one keeps its name.
  const knownLabels = new Map<string, string>();

  const missing = $derived(
    value !== null && !loading && !devices.some((device) => device.id === value)
  );

  const items = $derived.by((): DeviceItem[] => {
    for (const device of devices) {
      knownLabels.set(device.id, device.label);
    }
    const list: DeviceItem[] = [];
    if (allowNone) {
      list.push({ label: noneLabel, none: true, value: NONE_VALUE });
    }
    for (const device of devices) {
      list.push({ device, label: device.label, value: device.id });
    }
    if (missing && value !== null) {
      const remembered = knownLabels.get(value) ?? "Unknown device";
      list.push({
        label: `${remembered} (disconnected)`,
        missing: true,
        value,
      });
    }
    return list;
  });

  const selected = $derived(value === null && allowNone ? NONE_VALUE : value);

  /** Labels for bits-ui's typeahead on the closed trigger. */
  const selectItems = $derived(
    items.map((item) => ({
      disabled:
        item.missing ??
        (!item.none && (item.device?.status ?? "available") !== "available"),
      label: item.label,
      value: item.value,
    }))
  );

  const select = (next: string) => {
    const id = next === NONE_VALUE || next === "" ? null : next;
    if (valueProp === undefined) {
      uncontrolled = id;
    }
    onValueChange?.(id);
  };

  setAudioDeviceSelect({
    get items() {
      return items;
    },
    get loading() {
      return loading;
    },
    get missing() {
      return missing;
    },
    get onRequestPermission() {
      return onRequestPermission;
    },
    get permission() {
      return permission;
    },
    get selected() {
      return selected;
    },
  });
</script>

<!-- A getter/setter binding keeps a controlled value put until the parent updates it. -->
<Select.Root
  type="single"
  bind:value={() => selected ?? "", select}
  {disabled}
  items={selectItems}
>
  {#if children}
    {@render children()}
  {:else}
    <AudioDeviceSelectTrigger>
      <AudioDeviceSelectValue />
    </AudioDeviceSelectTrigger>
    <AudioDeviceSelectContent />
  {/if}
</Select.Root>
