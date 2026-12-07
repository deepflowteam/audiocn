<script lang="ts" module>
  import type { MixerChannelInit } from "$lib/registry/hooks/use-mixer.svelte.js";
  import type { UseSystemAudioResult } from "$lib/registry/hooks/use-system-audio.svelte.js";
  import type {
    FrameSource,
    MeterFrame,
    Orientation,
  } from "$lib/registry/lib/audio/types.js";
  import type { ChannelStripStatusTone } from "$lib/registry/ui/channel-strip/index.js";

  export type MixerSourceId = "microphone" | "system" | "music" | "sounds";

  export interface MixerTrack {
    id: string;
    title: string;
    artist?: string;
    src: string;
  }

  export interface MixerSound {
    id: string;
    label: string;
    src: string | AudioBuffer;
    hotkey?: string;
    accent?: string;
  }

  export interface SystemAudioMixerProps {
    /** Rows or console strips. Default `horizontal`. */
    defaultOrientation?: Orientation;
    /** Which sources to show. Default all four. */
    sources?: MixerSourceId[];
    /** Save mixer settings to localStorage under this key. */
    persistKey?: string;
    /** The mixed output, for recording or streaming. */
    onOutputChange?: (stream: MediaStream | null) => void;
    /** Tracks for the music channel. */
    tracks?: MixerTrack[];
    /** Sounds for the sounds channel. */
    sounds?: MixerSound[];
    class?: string;
  }

  const ALL_SOURCES: MixerSourceId[] = [
    "microphone",
    "system",
    "music",
    "sounds",
  ];

  const NO_TRACKS: MixerTrack[] = [];
  const NO_SOUNDS: MixerSound[] = [];

  const CHANNELS: MixerChannelInit[] = [
    { id: "microphone" },
    { gainDb: -6, id: "system" },
    { gainDb: -12, id: "music", monitor: true },
    { gainDb: -6, id: "sounds", monitor: true },
  ];

  interface Status {
    label: string;
    tone: ChannelStripStatusTone;
  }

  const systemStatus = (system: UseSystemAudioResult): Status => {
    if (system.status === "active") {
      return { label: "On", tone: "live" };
    }
    if (system.status === "unsupported") {
      return { label: "Unsupported", tone: "warning" };
    }
    return { label: "Off", tone: "default" };
  };
</script>

<script lang="ts">
  import ArrowCounterClockwiseIcon from "phosphor-svelte/lib/ArrowCounterClockwiseIcon";
  import DesktopIcon from "phosphor-svelte/lib/DesktopIcon";
  import MusicNotesIcon from "phosphor-svelte/lib/MusicNotesIcon";
  import PauseIcon from "phosphor-svelte/lib/PauseIcon";
  import PlayIcon from "phosphor-svelte/lib/PlayIcon";
  import SkipForwardIcon from "phosphor-svelte/lib/SkipForwardIcon";
  import SquaresFourIcon from "phosphor-svelte/lib/SquaresFourIcon";
  import WaveformIcon from "phosphor-svelte/lib/WaveformIcon";
  import { untrack } from "svelte";

  import { useAudioPlayer } from "$lib/registry/hooks/use-audio-player.svelte.js";
  import { useGainNode } from "$lib/registry/hooks/use-gain-node.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { useMixer } from "$lib/registry/hooks/use-mixer.svelte.js";
  import { useSystemAudio } from "$lib/registry/hooks/use-system-audio.svelte.js";
  import { useWebAudioMixer } from "$lib/registry/hooks/use-web-audio-mixer.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import { ChannelStripNotice } from "$lib/registry/ui/channel-strip/index.js";
  import * as Mixer from "$lib/registry/ui/mixer/index.js";
  import * as Popover from "$lib/registry/ui/popover/index.js";
  import * as SoundPad from "$lib/registry/ui/sound-pad/index.js";
  import { Switch } from "$lib/registry/ui/switch/index.js";
  import * as Tabs from "$lib/registry/ui/tabs/index.js";
  import { cn } from "$lib/utils.js";

  import MicrophoneChannel from "./microphone-channel.svelte";
  import MixerMasterStrip from "./mixer-master-strip.svelte";
  import MixerPad from "./mixer-pad.svelte";
  import MixerSourceStrip from "./mixer-source-strip.svelte";

  let {
    defaultOrientation = "horizontal",
    sources = ALL_SOURCES,
    persistKey,
    onOutputChange,
    tracks = NO_TRACKS,
    sounds = NO_SOUNDS,
    class: className,
  }: SystemAudioMixerProps = $props();

  let orientation = $state<Orientation>(untrack(() => defaultOrientation));
  const mixer = useMixer(() => ({ channels: CHANNELS, persistKey }));

  let deviceId = $state<string | null>(null);
  const microphone = useMicrophone(() => ({ deviceId }));
  const system = useSystemAudio();

  let trackIndex = $state(0);
  const track = $derived(tracks[trackIndex]);
  const nextTrack = () => {
    trackIndex = tracks.length > 0 ? (trackIndex + 1) % tracks.length : 0;
  };
  const player = useAudioPlayer(() => ({
    onEnded: nextTrack,
    src: track?.src,
  }));

  // Sound pads play into one bus so the mixer sees them as a single source.
  const soundBus = useGainNode(() => ({ destination: null }));

  const graph = useWebAudioMixer(
    () => mixer,
    () => ({
      ducking: { targets: ["music"], trigger: "microphone" },
      inputs: {
        microphone: microphone.stream,
        music: player.element,
        sounds: soundBus.current,
        system: system.stream,
      },
    })
  );

  // Fires when the stream changes, not on every change of the props.
  $effect(() => {
    const stream = graph.output;
    untrack(() => onOutputChange?.(stream));
  });

  const show = (id: MixerSourceId) => sources.includes(id);
  const meterFor = (id: MixerSourceId): FrameSource<MeterFrame> =>
    graph.meters[id] ?? graph.master.meter;
</script>

{#snippet systemChannel(meter: FrameSource<MeterFrame>)}
  {@const active = system.status === "active"}
  <MixerSourceStrip
    accent="var(--chart-4)"
    description={active ? "Capturing" : "Share a screen or tab with audio"}
    id="system"
    {meter}
    {mixer}
    monitorable={false}
    status={systemStatus(system)}
    title="System audio"
  >
    {#snippet icon()}
      <DesktopIcon />
    {/snippet}
    {#snippet actions()}
      <Switch
        aria-label="Capture system audio"
        bind:checked={
          () => active, (checked) => (checked ? system.start() : system.stop())
        }
        disabled={!system.isSupported}
        size="sm"
      />
    {/snippet}
    {#snippet notice()}
      {#if system.status === "no-audio"}
        <ChannelStripNotice variant="warning">
          Nothing to hear: tick "Share audio" in the browser's picker.
        </ChannelStripNotice>
      {/if}
    {/snippet}
  </MixerSourceStrip>
{/snippet}

{#snippet musicChannel(meter: FrameSource<MeterFrame>)}
  <MixerSourceStrip
    accent="var(--chart-1)"
    description={track ? track.title : "No tracks"}
    id="music"
    {meter}
    {mixer}
    status={player.playing ? { label: "Playing", tone: "live" } : undefined}
    title="Music"
  >
    {#snippet icon()}
      <MusicNotesIcon />
    {/snippet}
    {#snippet actions()}
      <Button
        aria-label={player.playing ? "Pause music" : "Play music"}
        disabled={!track}
        onclick={() => player.toggle()}
        size="icon-xs"
        variant="ghost"
      >
        {#if player.playing}
          <PauseIcon />
        {:else}
          <PlayIcon />
        {/if}
      </Button>
      <Button
        aria-label="Next track"
        disabled={tracks.length < 2}
        onclick={nextTrack}
        size="icon-xs"
        variant="ghost"
      >
        <SkipForwardIcon />
      </Button>
    {/snippet}
  </MixerSourceStrip>
{/snippet}

{#snippet soundsChannel(meter: FrameSource<MeterFrame>)}
  <MixerSourceStrip
    accent="var(--chart-3)"
    description={`${sounds.length} pads`}
    id="sounds"
    {meter}
    {mixer}
    title="Sounds"
  >
    {#snippet icon()}
      <WaveformIcon />
    {/snippet}
    {#snippet actions()}
      <Popover.Root>
        <Popover.Trigger>
          {#snippet child({ props })}
            <Button
              {...props}
              aria-label="Sound pads"
              disabled={sounds.length === 0}
              size="icon-xs"
              variant="ghost"
            >
              <SquaresFourIcon />
            </Button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content class="w-80">
          <SoundPad.Grid class="[--pad-min-width:4rem]" columns={4} hotkeys>
            {#each sounds as sound (sound.id)}
              <MixerPad bus={soundBus.current} {sound} />
            {/each}
          </SoundPad.Grid>
        </Popover.Content>
      </Popover.Root>
    {/snippet}
  </MixerSourceStrip>
{/snippet}

<Mixer.Root
  class={cn("[--channel-strip-header-width:16rem]", className)}
  {orientation}
>
  <Mixer.Header>
    <Mixer.Title>Audio mixer</Mixer.Title>
    <Mixer.Actions>
      <Tabs.Root
        bind:value={
          () => orientation, (value) => (orientation = value as Orientation)
        }
      >
        <Tabs.List>
          <Tabs.Trigger value="horizontal">Rows</Tabs.Trigger>
          <Tabs.Trigger value="vertical">Console</Tabs.Trigger>
        </Tabs.List>
      </Tabs.Root>
      <Button
        aria-label="Reset mixer"
        onclick={() => mixer.reset()}
        size="icon-sm"
        variant="ghost"
      >
        <ArrowCounterClockwiseIcon />
      </Button>
    </Mixer.Actions>
  </Mixer.Header>
  <Mixer.Channels>
    {#if show("microphone")}
      <MicrophoneChannel
        {deviceId}
        meter={meterFor("microphone")}
        {microphone}
        {mixer}
        onDeviceChange={(id) => (deviceId = id)}
      />
    {/if}
    {#if show("system")}
      {@render systemChannel(meterFor("system"))}
    {/if}
    {#if show("music")}
      {@render musicChannel(meterFor("music"))}
    {/if}
    {#if show("sounds")}
      {@render soundsChannel(meterFor("sounds"))}
    {/if}
  </Mixer.Channels>
  <Mixer.Empty>No audio sources.</Mixer.Empty>
  <Mixer.Separator />
  <Mixer.Master>
    <MixerMasterStrip meter={graph.master.meter} {mixer} />
  </Mixer.Master>
</Mixer.Root>
