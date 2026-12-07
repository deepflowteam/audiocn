<script lang="ts" module>
  import type { UseMicrophoneResult } from "$lib/registry/hooks/use-microphone.svelte.js";
  import type { Mixer } from "$lib/registry/hooks/use-mixer.svelte.js";
  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { ChannelStripStatusTone } from "$lib/registry/ui/channel-strip/index.js";

  export interface MicrophoneChannelProps {
    microphone: UseMicrophoneResult;
    deviceId: string | null;
    onDeviceChange: (deviceId: string | null) => void;
    mixer: Mixer;
    meter: FrameSource<MeterFrame>;
  }

  const microphoneStatus = (
    microphone: UseMicrophoneResult,
    audible: boolean
  ): { label: string; tone: ChannelStripStatusTone } => {
    if (microphone.status === "active") {
      return audible
        ? { label: "Live", tone: "live" }
        : { label: "Muted", tone: "muted" };
    }
    if (microphone.status === "denied") {
      return { label: "Blocked", tone: "error" };
    }
    return { label: "Off", tone: "default" };
  };
</script>

<script lang="ts">
  import GearSixIcon from "phosphor-svelte/lib/GearSixIcon";
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";

  import { useAudioDevices } from "$lib/registry/hooks/use-audio-devices.svelte.js";
  import { AudioDeviceSelect } from "$lib/registry/ui/audio-device-select/index.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import { ChannelStripNotice } from "$lib/registry/ui/channel-strip/index.js";
  import * as Popover from "$lib/registry/ui/popover/index.js";

  import MixerSourceStrip from "./mixer-source-strip.svelte";

  let {
    microphone,
    deviceId,
    onDeviceChange,
    mixer,
    meter,
  }: MicrophoneChannelProps = $props();

  const devices = useAudioDevices();
  const active = $derived(microphone.status === "active");
  const deviceLabel = $derived(
    devices.devices.find((device) => device.id === deviceId)?.label ??
      "Default microphone"
  );
</script>

<MixerSourceStrip
  accent="var(--chart-2)"
  description={active ? deviceLabel : "Not listening"}
  id="microphone"
  {meter}
  {mixer}
  status={microphoneStatus(microphone, mixer.isAudible("microphone"))}
  title="Microphone"
>
  {#snippet icon()}
    <MicrophoneIcon />
  {/snippet}
  {#snippet actions()}
    <Popover.Root>
      <Popover.Trigger>
        {#snippet child({ props })}
          <Button
            {...props}
            aria-label="Microphone settings"
            size="icon-xs"
            variant="ghost"
          >
            <GearSixIcon />
          </Button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="w-72">
        <AudioDeviceSelect
          devices={devices.devices}
          loading={devices.isLoading}
          onRequestPermission={() => devices.requestPermission()}
          onValueChange={onDeviceChange}
          permission={devices.permission === "unsupported"
            ? "denied"
            : devices.permission}
          value={deviceId}
        />
      </Popover.Content>
    </Popover.Root>
    <Button
      onclick={active ? microphone.stop : microphone.start}
      size="xs"
      variant={active ? "secondary" : "outline"}
    >
      {active ? "Stop" : "Start"}
    </Button>
  {/snippet}
  {#snippet notice()}
    {#if microphone.status === "denied"}
      <ChannelStripNotice variant="destructive">
        Microphone access is blocked. Allow it in your browser's site settings.
      </ChannelStripNotice>
    {/if}
  {/snippet}
</MixerSourceStrip>
