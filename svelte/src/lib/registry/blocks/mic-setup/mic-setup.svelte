<script lang="ts" module>
  export interface MicSetupProps {
    deviceId?: string | null;
    onDeviceChange?: (deviceId: string | null) => void;
    gainDb?: number;
    onGainChange?: (gainDb: number) => void;
    muted?: boolean;
    onMutedChange?: (muted: boolean) => void;
    /** Open the microphone on mount instead of waiting for a click. Default false. */
    autoStart?: boolean;
    class?: string;
  }
</script>

<script lang="ts">
  import CheckCircleIcon from "phosphor-svelte/lib/CheckCircleIcon";
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";
  import WarningCircleIcon from "phosphor-svelte/lib/WarningCircleIcon";
  import { untrack } from "svelte";

  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useAudioDevices } from "$lib/registry/hooks/use-audio-devices.svelte.js";
  import { useGainNode } from "$lib/registry/hooks/use-gain-node.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { dbToGain } from "$lib/registry/lib/audio/decibels.js";
  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";
  import * as Alert from "$lib/registry/ui/alert/index.js";
  import * as AudioDeviceSelect from "$lib/registry/ui/audio-device-select/index.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import * as Card from "$lib/registry/ui/card/index.js";
  import { DbReadout } from "$lib/registry/ui/db-readout/index.js";
  import * as Field from "$lib/registry/ui/field/index.js";
  import * as LevelMeter from "$lib/registry/ui/level-meter/index.js";
  import { LiveWaveform } from "$lib/registry/ui/live-waveform/index.js";
  import * as ParameterSlider from "$lib/registry/ui/parameter-slider/index.js";
  import { Switch } from "$lib/registry/ui/switch/index.js";

  const CHECK_DURATION_MS = 3000;

  type CheckResult = "good" | "quiet" | "loud" | "silent";

  const RESULTS: Record<
    CheckResult,
    { title: string; description: string; ok: boolean }
  > = {
    good: {
      description: "Your level sits in the right range.",
      ok: true,
      title: "Sounds good",
    },
    loud: {
      description: "Your voice clipped. Lower the gain.",
      ok: false,
      title: "Too loud",
    },
    quiet: {
      description: "Raise the gain or move closer.",
      ok: false,
      title: "Too quiet",
    },
    silent: {
      description: "Check the device and that it is not muted.",
      ok: false,
      title: "No signal",
    },
  };

  const judge = (peakDb: number): CheckResult => {
    if (peakDb < -55) {
      return "silent";
    }
    if (peakDb >= -1) {
      return "loud";
    }
    if (peakDb < -30) {
      return "quiet";
    }
    return "good";
  };

  /** Runs the microphone through a gain stage and analyses the result. */
  const useMicInput = (
    options: () => {
      stream: MediaStream | null;
      gainDb: number;
      muted: boolean;
    }
  ) => {
    // Not routed to the speakers: the analyser taps it, and nothing else.
    const gainNode = useGainNode(() => ({
      destination: null,
      gain: options().muted ? 0 : dbToGain(options().gainDb),
      input: options().stream,
    }));
    return useAudioAnalyser(
      () => (options().stream ? gainNode.current : null),
      () => ({ historySize: 120 })
    );
  };

  /** Listens for a few seconds, then judges the loudest peak. */
  const useLevelCheck = (meter: FrameSource<MeterFrame>) => {
    let checking = $state(false);
    let result = $state<CheckResult | null>(null);
    let peak = Number.NEGATIVE_INFINITY;

    $effect(() => {
      if (!checking) {
        return;
      }
      return untrack(() => {
        peak = Number.NEGATIVE_INFINITY;
        const unsubscribe = meter.subscribe((frame) => {
          for (const level of frame.channels) {
            peak = Math.max(peak, level.peakDb);
          }
        });
        const timer = setTimeout(() => {
          checking = false;
          result = judge(peak);
        }, CHECK_DURATION_MS);
        return () => {
          unsubscribe();
          clearTimeout(timer);
        };
      });
    });

    const start = () => {
      result = null;
      checking = true;
    };

    return {
      get checking() {
        return checking;
      },
      get result() {
        return result;
      },
      start,
    };
  };

  let {
    deviceId: deviceIdProp,
    onDeviceChange,
    gainDb: gainDbProp,
    onGainChange,
    muted: mutedProp,
    onMutedChange,
    autoStart = false,
    class: className,
  }: MicSetupProps = $props();

  const muteId = $props.id();
  let started = $state(untrack(() => autoStart));
  let deviceIdState = $state<string | null>(null);
  let gainState = $state(0);
  let mutedState = $state(false);
  const deviceId = $derived(
    deviceIdProp === undefined ? deviceIdState : deviceIdProp
  );
  const gainDb = $derived(gainDbProp ?? gainState);
  const muted = $derived(mutedProp ?? mutedState);

  const devices = useAudioDevices();
  const microphone = useMicrophone(() => ({ deviceId, enabled: started }));
  const analyser = useMicInput(() => ({
    gainDb,
    muted,
    stream: microphone.stream,
  }));
  const levelCheck = useLevelCheck(analyser.meter);

  const setDeviceId = (next: string | null) => {
    deviceIdState = next;
    onDeviceChange?.(next);
  };
  const setGain = (next: number) => {
    gainState = next;
    onGainChange?.(next);
  };
  const setMuted = (next: boolean) => {
    mutedState = next;
    onMutedChange?.(next);
  };

  const active = $derived(microphone.status === "active");
  const verdict = $derived(
    levelCheck.result ? RESULTS[levelCheck.result] : null
  );
</script>

<Card.Root class={className}>
  <Card.Header>
    <Card.Title>Microphone</Card.Title>
    <Card.Description>Pick a microphone and check your level.</Card.Description>
  </Card.Header>
  <Card.Content>
    <Field.Group>
      <Field.Field>
        <Field.Label>Device</Field.Label>
        <AudioDeviceSelect.Root
          devices={devices.devices}
          loading={devices.isLoading}
          onRequestPermission={() => devices.requestPermission()}
          onValueChange={setDeviceId}
          permission={devices.permission === "unsupported"
            ? "denied"
            : devices.permission}
          value={deviceId}
        >
          <AudioDeviceSelect.Trigger>
            <MicrophoneIcon class="text-muted-foreground" />
            <AudioDeviceSelect.Value placeholder="Default microphone" />
          </AudioDeviceSelect.Trigger>
          <AudioDeviceSelect.Content />
        </AudioDeviceSelect.Root>
        <AudioDeviceSelect.Preview class="relative">
          {#if !active}
            <Button
              class="absolute inset-0 z-10 m-auto w-fit"
              onclick={() => {
                started = true;
              }}
              size="xs"
              variant="outline"
            >
              Turn on microphone
            </Button>
          {/if}
          <LiveWaveform
            active={active && !muted}
            aria-label="Microphone preview"
            barWidth={2}
            class="h-10"
            mode="scrolling"
            source={analyser.visual}
          />
        </AudioDeviceSelect.Preview>
      </Field.Field>
      <Field.Field>
        <div class="flex items-center justify-between">
          <Field.Label>Level</Field.Label>
          <DbReadout
            class="text-xs text-muted-foreground"
            holdMs={500}
            source={analyser.meter}
          />
        </div>
        <LevelMeter.Root aria-label="Microphone level" source={analyser.meter}>
          <LevelMeter.Channels>
            <LevelMeter.Channel>
              <LevelMeter.Track>
                <LevelMeter.Bar />
                <LevelMeter.Hold />
              </LevelMeter.Track>
            </LevelMeter.Channel>
            <LevelMeter.Scale />
          </LevelMeter.Channels>
          <LevelMeter.Clip />
        </LevelMeter.Root>
      </Field.Field>
      <ParameterSlider.Root
        max={24}
        min={-24}
        onValueChange={setGain}
        origin={0}
        resetValue={0}
        unit="dB"
        value={gainDb}
      >
        <ParameterSlider.Header>
          <ParameterSlider.Label>Gain</ParameterSlider.Label>
          <ParameterSlider.Reset />
          <ParameterSlider.Input />
        </ParameterSlider.Header>
        <ParameterSlider.Control />
      </ParameterSlider.Root>
      <Field.Field orientation="horizontal">
        <Switch bind:checked={() => muted, setMuted} id={muteId} />
        <Field.Label for={muteId}>Mute microphone</Field.Label>
      </Field.Field>
      <div class="flex flex-col gap-3">
        <Button
          class="self-start"
          disabled={!active || levelCheck.checking}
          onclick={levelCheck.start}
          variant="outline"
        >
          {levelCheck.checking ? "Listening… say a few words" : "Check level"}
        </Button>
        {#if verdict}
          <Alert.Root variant={verdict.ok ? "default" : "destructive"}>
            {#if verdict.ok}
              <CheckCircleIcon />
            {:else}
              <WarningCircleIcon />
            {/if}
            <Alert.Title>{verdict.title}</Alert.Title>
            <Alert.Description>{verdict.description}</Alert.Description>
          </Alert.Root>
        {/if}
        {#if microphone.status === "denied"}
          <Alert.Root variant="destructive">
            <WarningCircleIcon />
            <Alert.Title>Microphone blocked</Alert.Title>
            <Alert.Description>
              Allow microphone access in your browser's site settings.
            </Alert.Description>
          </Alert.Root>
        {/if}
      </div>
    </Field.Group>
  </Card.Content>
</Card.Root>
