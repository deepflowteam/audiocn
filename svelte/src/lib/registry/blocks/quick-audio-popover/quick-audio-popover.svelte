<script lang="ts" module>
  import type { Snippet } from "svelte";

  export interface QuickAudioPopoverProps {
    /** Extra content at the bottom, such as a link to full audio settings. */
    children?: Snippet;
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
  }
</script>

<script lang="ts">
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";
  import MicrophoneSlashIcon from "phosphor-svelte/lib/MicrophoneSlashIcon";

  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useAudioDevices } from "$lib/registry/hooks/use-audio-devices.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { useSystemAudio } from "$lib/registry/hooks/use-system-audio.svelte.js";
  import { AudioDeviceSelect } from "$lib/registry/ui/audio-device-select/index.js";
  import { BarVisualizer } from "$lib/registry/ui/bar-visualizer/index.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import * as Field from "$lib/registry/ui/field/index.js";
  import * as Popover from "$lib/registry/ui/popover/index.js";
  import { Separator } from "$lib/registry/ui/separator/index.js";
  import { Switch } from "$lib/registry/ui/switch/index.js";

  let {
    children,
    side = "bottom",
    align = "center",
  }: QuickAudioPopoverProps = $props();

  const systemAudioId = $props.id();
  const devices = useAudioDevices();
  let deviceId = $state<string | null>(null);
  let muted = $state(false);
  const microphone = useMicrophone(() => ({ deviceId }));
  const analyser = useAudioAnalyser(
    () => microphone.stream,
    () => ({ enabled: !muted })
  );
  const system = useSystemAudio();
  const live = $derived(microphone.status === "active" && !muted);
</script>

<Popover.Root>
  <Popover.Trigger>
    {#snippet child({ props })}
      <Button
        {...props}
        aria-label={live ? "Audio: microphone live" : "Audio settings"}
        variant="outline"
      >
        {#if live}
          <MicrophoneIcon data-icon="inline-start" />
        {:else}
          <MicrophoneSlashIcon data-icon="inline-start" />
        {/if}
        <BarVisualizer
          aria-hidden="true"
          barCount={5}
          class="h-4 w-8 text-foreground [--bar-gap:2px] [--bar-width:3px]"
          minLevel={0.15}
          source={live ? analyser.visual : null}
        />
      </Button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content {align} class="w-80" {side}>
    <Popover.Header>
      <Popover.Title>Audio</Popover.Title>
      <Popover.Description>Microphone and system audio.</Popover.Description>
    </Popover.Header>
    <Field.Group>
      <Field.Field>
        <Field.Label>Microphone</Field.Label>
        <AudioDeviceSelect
          devices={devices.devices}
          loading={devices.isLoading}
          onRequestPermission={() => devices.requestPermission()}
          onValueChange={(id) => (deviceId = id)}
          permission={devices.permission === "unsupported"
            ? "denied"
            : devices.permission}
          value={deviceId}
        />
      </Field.Field>
      <div class="flex gap-2">
        <Button
          class="flex-1"
          onclick={microphone.status === "active"
            ? microphone.stop
            : microphone.start}
          size="sm"
          variant="outline"
        >
          {microphone.status === "active" ? "Turn off" : "Turn on"}
        </Button>
        <Button
          class="flex-1"
          disabled={microphone.status !== "active"}
          onclick={() => (muted = !muted)}
          size="sm"
          variant={muted ? "destructive" : "outline"}
        >
          {muted ? "Unmute" : "Mute"}
        </Button>
      </div>
      <Separator />
      <Field.Field orientation="horizontal">
        <Field.Label for={systemAudioId}>System audio</Field.Label>
        <Switch
          bind:checked={
            () => system.status === "active",
            (checked) => (checked ? system.start() : system.stop())
          }
          disabled={!system.isSupported}
          id={systemAudioId}
        />
      </Field.Field>
      {@render children?.()}
    </Field.Group>
  </Popover.Content>
</Popover.Root>
