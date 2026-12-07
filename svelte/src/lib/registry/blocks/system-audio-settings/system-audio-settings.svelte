<script lang="ts" module>
  export interface SystemAudioSettingsProps {
    enabled?: boolean;
    onEnabledChange?: (enabled: boolean) => void;
    gainDb?: number;
    onGainChange?: (gainDb: number) => void;
    /** The captured stream after the level control, for your own routing. */
    onStreamChange?: (stream: MediaStream | null) => void;
    class?: string;
  }
</script>

<script lang="ts">
  import DesktopIcon from "phosphor-svelte/lib/DesktopIcon";
  import InfoIcon from "phosphor-svelte/lib/InfoIcon";
  import WarningIcon from "phosphor-svelte/lib/WarningIcon";
  import { untrack } from "svelte";

  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
  import { useGainNode } from "$lib/registry/hooks/use-gain-node.svelte.js";
  import { useSystemAudio } from "$lib/registry/hooks/use-system-audio.svelte.js";
  import type { SystemAudioStatus } from "$lib/registry/hooks/use-system-audio.svelte.js";
  import { dbToGain } from "$lib/registry/lib/audio/decibels.js";
  import * as Alert from "$lib/registry/ui/alert/index.js";
  import { Badge } from "$lib/registry/ui/badge/index.js";
  import * as Card from "$lib/registry/ui/card/index.js";
  import * as Field from "$lib/registry/ui/field/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";
  import * as ParameterSlider from "$lib/registry/ui/parameter-slider/index.js";
  import { Switch } from "$lib/registry/ui/switch/index.js";

  const DEFAULT_GAIN_DB = -6;

  const STATE_LABELS: Record<SystemAudioStatus, string> = {
    active: "On",
    denied: "Needs permission",
    ended: "Ended",
    idle: "Off",
    "no-audio": "No audio shared",
    prompting: "Choose what to share…",
    unsupported: "Unsupported",
  };

  let {
    enabled: enabledProp,
    onEnabledChange,
    gainDb: gainDbProp,
    onGainChange,
    onStreamChange,
    class: className,
  }: SystemAudioSettingsProps = $props();

  const enabledId = $props.id();
  const system = useSystemAudio();
  const audio = useAudioContext();
  let gainState = $state(DEFAULT_GAIN_DB);
  const gainDb = $derived(gainDbProp ?? gainState);
  const output = $derived(
    audio.context?.createMediaStreamDestination() ?? null
  );
  // The captured stream, through the level control, into a stream for the
  // parent. Not routed to the speakers.
  const gainNode = useGainNode(() => ({
    destination: output,
    gain: dbToGain(gainDb),
    input: system.stream,
  }));
  const analyser = useAudioAnalyser(
    () => (system.stream ? gainNode.current : null),
    () => ({ channels: "stereo" })
  );
  const active = $derived(system.status === "active");

  const processed = $derived(
    audio.context && gainNode.current && output && system.stream
      ? output.stream
      : null
  );

  // A new callback from the parent must not re-emit the same stream.
  $effect(() => {
    const stream = processed;
    untrack(() => onStreamChange?.(stream));
  });

  $effect(() => {
    const wanted = enabledProp;
    untrack(() => {
      if (wanted === true) {
        const capturing =
          system.status === "active" || system.status === "prompting";
        if (!capturing) {
          system.start();
        }
      } else if (wanted === false) {
        system.stop();
      }
    });
  });

  const setEnabled = (next: boolean) => {
    onEnabledChange?.(next);
    // Controlled, the effect above acts once the parent passes the new value.
    // When the prop already says so (capture ended while `enabled` stayed
    // true), nothing will change, so act here.
    const propWillChange = enabledProp !== undefined && enabledProp !== next;
    if (propWillChange) {
      return;
    }
    if (next) {
      system.start();
    } else {
      system.stop();
    }
  };

  const setGain = (next: number) => {
    gainState = next;
    onGainChange?.(next);
  };
</script>

<Card.Root class={className}>
  <Card.Header>
    <Card.Title>
      <span class="flex items-center gap-2">
        <DesktopIcon />
        System audio
      </span>
    </Card.Title>
    <Card.Description>
      Add the sound from your computer to your recording or stream.
    </Card.Description>
  </Card.Header>
  <Card.Content>
    <Field.Group>
      <Field.Field orientation="horizontal">
        <Field.Content>
          <div class="flex flex-wrap items-center gap-2">
            <Field.Label for={enabledId}>Capture system audio</Field.Label>
            <Badge variant={active ? "default" : "secondary"}>
              {STATE_LABELS[system.status]}
            </Badge>
          </div>
          <Field.Description>
            Your browser asks what to share. Choose a screen or tab and turn on
            its audio.
          </Field.Description>
        </Field.Content>
        <Switch
          bind:checked={
            () => active || system.status === "prompting", setEnabled
          }
          disabled={!system.isSupported}
          id={enabledId}
        />
      </Field.Field>
      <ParameterSlider.Root
        disabled={!active}
        max={12}
        min={-24}
        onValueChange={setGain}
        origin={0}
        resetValue={DEFAULT_GAIN_DB}
        unit="dB"
        value={gainDb}
      >
        <ParameterSlider.Header>
          <ParameterSlider.Label>Level</ParameterSlider.Label>
          <ParameterSlider.Reset />
          <ParameterSlider.Input />
        </ParameterSlider.Header>
        <ParameterSlider.Control />
      </ParameterSlider.Root>
      {#if active}
        <LevelMeter
          aria-label="System audio level"
          channelCount={2}
          source={analyser.meter}
        />
      {/if}
      {#if system.isSupported}
        <Alert.Root>
          <InfoIcon />
          <Alert.Title>What gets captured</Alert.Title>
          <Alert.Description>
            Everything the shared screen, window or tab plays. Some browsers
            only offer tab audio.
          </Alert.Description>
        </Alert.Root>
      {:else}
        <Alert.Root variant="destructive">
          <WarningIcon />
          <Alert.Title>Not available in this browser</Alert.Title>
          <Alert.Description>
            This browser cannot capture system audio. Try a Chromium-based
            browser.
          </Alert.Description>
        </Alert.Root>
      {/if}
      {#if system.status === "denied"}
        <Alert.Root variant="destructive">
          <WarningIcon />
          <Alert.Title>Capture was not started</Alert.Title>
          <Alert.Description>
            No screen or tab was shared. Turn capture on again and approve the
            browser's sharing request. If access is blocked, allow screen
            sharing in your browser or system settings.
          </Alert.Description>
        </Alert.Root>
      {/if}
      {#if system.status === "no-audio"}
        <Alert.Root variant="destructive">
          <WarningIcon />
          <Alert.Title>No audio was shared</Alert.Title>
          <Alert.Description>
            Turn capture on again and tick the option to share audio.
          </Alert.Description>
        </Alert.Root>
      {/if}
    </Field.Group>
  </Card.Content>
</Card.Root>
