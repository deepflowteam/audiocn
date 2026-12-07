<script lang="ts" module>
  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";

  export interface MusicTrack {
    id: string;
    title: string;
    artist?: string;
    src: string;
    artwork?: string;
    /** Seconds, shown before the file loads. */
    duration?: number;
  }

  export interface MusicPlayerProps {
    tracks?: MusicTrack[];
    defaultTracks?: MusicTrack[];
    onTrackChange?: (track: MusicTrack) => void;
    /** A level source, usually the microphone, that ducks the music. */
    duckingSource?: FrameSource<MeterFrame> | null;
    /** Route the music into a mixer instead of the speakers. */
    output?: AudioNode | null;
    class?: string;
  }

  type Repeat = "off" | "all" | "one";

  const NO_TRACKS: MusicTrack[] = [];
  const DUCK_THRESHOLD_DB = -35;
  const DUCK_ATTACK = 0.02;
  const DUCK_RELEASE = 0.15;
  /** How long a duck holds after the last loud frame before it lets go. */
  const DUCK_HOLD = 0.2;

  const nextRepeat: Record<Repeat, Repeat> = {
    all: "one",
    off: "all",
    one: "off",
  };
</script>

<script lang="ts">
  import MusicNotesIcon from "phosphor-svelte/lib/MusicNotesIcon";
  import PauseIcon from "phosphor-svelte/lib/PauseIcon";
  import PlayIcon from "phosphor-svelte/lib/PlayIcon";
  import RepeatIcon from "phosphor-svelte/lib/RepeatIcon";
  import RepeatOnceIcon from "phosphor-svelte/lib/RepeatOnceIcon";
  import ShuffleIcon from "phosphor-svelte/lib/ShuffleIcon";
  import SkipBackIcon from "phosphor-svelte/lib/SkipBackIcon";
  import SkipForwardIcon from "phosphor-svelte/lib/SkipForwardIcon";
  import SpeakerHighIcon from "phosphor-svelte/lib/SpeakerHighIcon";
  import SpeakerXIcon from "phosphor-svelte/lib/SpeakerXIcon";
  import { untrack } from "svelte";

  import { getMediaElementSource } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
  import { useAudioPlayer } from "$lib/registry/hooks/use-audio-player.svelte.js";
  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { useWaveformData } from "$lib/registry/hooks/use-waveform-data.svelte.js";
  import { dbToGain } from "$lib/registry/lib/audio/decibels.js";
  import { formatTime } from "$lib/registry/lib/audio/time.js";
  import * as AudioPlayer from "$lib/registry/ui/audio-player/index.js";
  import * as Card from "$lib/registry/ui/card/index.js";
  import * as Empty from "$lib/registry/ui/empty/index.js";
  import { Label } from "$lib/registry/ui/label/index.js";
  import * as ParameterSlider from "$lib/registry/ui/parameter-slider/index.js";
  import { Switch } from "$lib/registry/ui/switch/index.js";
  import { Toggle } from "$lib/registry/ui/toggle/index.js";
  import * as TrackList from "$lib/registry/ui/track-list/index.js";
  import * as VolumeControl from "$lib/registry/ui/volume-control/index.js";
  import * as Waveform from "$lib/registry/ui/waveform/index.js";

  let {
    tracks: tracksProp,
    defaultTracks = NO_TRACKS,
    onTrackChange,
    duckingSource,
    output,
    class: className,
  }: MusicPlayerProps = $props();

  const tracks = $derived(tracksProp ?? defaultTracks);
  const duckingId = $props.id();
  let index = $state(0);
  let shuffle = $state(false);
  let repeat = $state<Repeat>("all");
  let ducking = $state(true);
  // Once the listener has played or picked a track, later tracks play on
  // their own, including after repeat-all wraps back to the first.
  let autoAdvance = $state(false);
  let duckAmountDb = $state(-12);
  const track = $derived(tracks[index]);

  const go = (direction: number) => {
    if (tracks.length === 0) {
      return;
    }
    let next = (index + direction + tracks.length) % tracks.length;
    if (shuffle && tracks.length > 1) {
      next =
        (index + 1 + Math.floor(Math.random() * (tracks.length - 1))) %
        tracks.length;
    }
    index = next;
    autoAdvance = true;
    const nextTrack = tracks[next];
    if (nextTrack) {
      onTrackChange?.(nextTrack);
    }
  };

  const select = (item: MusicTrack, position: number) => {
    const current = index;
    index = position;
    onTrackChange?.(item);
    if (position === current) {
      player.toggle();
    } else {
      autoAdvance = true;
    }
  };

  const player = useAudioPlayer(() => ({
    autoPlay: autoAdvance,
    loop: repeat === "one",
    onEnded: () => {
      if (repeat === "all" || index < tracks.length - 1) {
        go(1);
      }
    },
    src: track?.src,
  }));
  const waveform = useWaveformData(
    () => track?.src ?? null,
    () => ({ samples: 400 })
  );

  const audio = useAudioContext();
  const duckGain = $derived(audio.context?.createGain() ?? null);
  const routed = $derived(output !== undefined || duckingSource !== undefined);

  $effect(() => {
    const { context } = audio;
    const gain = duckGain;
    const destination = output;
    const { element } = player;
    const isRouted = routed;
    return untrack(() => {
      if (!(context && gain && element && isRouted)) {
        return;
      }
      const source = getMediaElementSource(context, element);
      try {
        source.disconnect(context.destination);
      } catch {
        // Not connected to the speakers.
      }
      source.connect(gain);
      const target =
        destination === undefined ? context.destination : destination;
      if (target) {
        gain.connect(target);
      }
      return () => {
        source.disconnect(gain);
        if (target) {
          gain.disconnect(target);
        }
        source.connect(context.destination);
      };
    });
  });

  useFrameSource(
    () => duckingSource,
    (frame) => {
      const { context } = audio;
      if (!(duckGain && context)) {
        return;
      }
      let loudest = Number.NEGATIVE_INFINITY;
      for (const level of frame.channels) {
        loudest = Math.max(loudest, level.peakDb);
      }
      if (!(ducking && loudest >= DUCK_THRESHOLD_DB)) {
        return;
      }
      // Each loud frame ducks and schedules its own release, so the music
      // comes back when the voice goes quiet or its frames stop arriving
      // (the mic is turned off, ducking is switched off).
      const now = context.currentTime;
      const { gain } = duckGain;
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(dbToGain(duckAmountDb), now, DUCK_ATTACK);
      gain.setTargetAtTime(1, now + DUCK_HOLD, DUCK_RELEASE);
    },
    { enabled: () => routed && Boolean(duckGain) }
  );
</script>

{#if tracks.length === 0}
  <Empty.Root class={className}>
    <Empty.Header>
      <Empty.Media variant="icon">
        <MusicNotesIcon />
      </Empty.Media>
      <Empty.Title>No music</Empty.Title>
      <Empty.Description>Add tracks to start playing.</Empty.Description>
    </Empty.Header>
  </Empty.Root>
{:else}
  <Card.Root class={className}>
    <Card.Content>
      <div class="flex flex-col gap-4">
        <AudioPlayer.Root
          class="flex-col items-stretch gap-3"
          onNext={() => go(1)}
          onPrevious={() => go(-1)}
          {player}
        >
          <div class="flex items-center gap-3">
            {#if track?.artwork}
              <AudioPlayer.Artwork src={track.artwork} />
            {:else}
              <span
                class="flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"
              >
                <MusicNotesIcon class="size-5" />
              </span>
            {/if}
            <div class="flex min-w-0 flex-1 flex-col">
              <AudioPlayer.Title>{track?.title}</AudioPlayer.Title>
              <AudioPlayer.Description>{track?.artist}</AudioPlayer.Description>
            </div>
          </div>
          <Waveform.Root
            class="h-14"
            currentTime={player.currentTime}
            duration={waveform.duration || player.duration}
            loading={waveform.status === "loading"}
            onSeekCommitted={(value) => player.seek(value)}
            peaks={waveform.peaks}
            time={player.time}
          >
            <Waveform.Canvas />
            <Waveform.Cursor />
            <Waveform.Hover />
          </Waveform.Root>
          <div class="flex items-center justify-between">
            <AudioPlayer.Time />
            <AudioPlayer.Time type="remaining" />
          </div>
          <div class="flex items-center justify-between gap-2">
            <Toggle aria-label="Shuffle" bind:pressed={shuffle} size="sm">
              <ShuffleIcon />
            </Toggle>
            <AudioPlayer.Controls>
              <AudioPlayer.Previous>
                <SkipBackIcon />
              </AudioPlayer.Previous>
              <AudioPlayer.Play>
                {#snippet children({ playing })}
                  {#if playing}
                    <PauseIcon weight="fill" />
                  {:else}
                    <PlayIcon weight="fill" />
                  {/if}
                {/snippet}
              </AudioPlayer.Play>
              <AudioPlayer.Next>
                <SkipForwardIcon />
              </AudioPlayer.Next>
            </AudioPlayer.Controls>
            <!-- The pressed state follows the repeat mode, so every press moves it on. -->
            <Toggle
              aria-label={`Repeat: ${repeat}`}
              bind:pressed={
                () => repeat !== "off", () => (repeat = nextRepeat[repeat])
              }
              size="sm"
            >
              {#if repeat === "one"}
                <RepeatOnceIcon />
              {:else}
                <RepeatIcon />
              {/if}
            </Toggle>
          </div>
          <AudioPlayer.Volume>
            <VolumeControl.Mute>
              {#if player.muted}
                <SpeakerXIcon />
              {:else}
                <SpeakerHighIcon />
              {/if}
            </VolumeControl.Mute>
            <VolumeControl.Slider />
          </AudioPlayer.Volume>
        </AudioPlayer.Root>
        <TrackList.Root variant="outline">
          {#each tracks as item, position (item.id)}
            <TrackList.Item
              active={position === index}
              onSelect={() => select(item, position)}
              playing={position === index && player.playing}
            >
              <TrackList.ItemIndex>{position + 1}</TrackList.ItemIndex>
              <TrackList.ItemContent>
                <TrackList.ItemTitle>{item.title}</TrackList.ItemTitle>
                {#if item.artist}
                  <TrackList.ItemDescription>
                    {item.artist}
                  </TrackList.ItemDescription>
                {/if}
              </TrackList.ItemContent>
              <TrackList.ItemDuration>
                {item.duration ? formatTime(item.duration) : null}
              </TrackList.ItemDuration>
            </TrackList.Item>
          {/each}
        </TrackList.Root>
        {#if duckingSource !== undefined}
          <div class="flex flex-col gap-3 rounded-xl border p-3">
            <div class="flex items-center justify-between">
              <Label for={duckingId}>Lower music while you talk</Label>
              <Switch bind:checked={ducking} id={duckingId} size="sm" />
            </div>
            <ParameterSlider.Root
              disabled={!ducking}
              max={0}
              min={-30}
              onValueChange={(value) => (duckAmountDb = value)}
              unit="dB"
              value={duckAmountDb}
            >
              <ParameterSlider.Header>
                <ParameterSlider.Label>Amount</ParameterSlider.Label>
                <ParameterSlider.Value />
              </ParameterSlider.Header>
              <ParameterSlider.Control />
            </ParameterSlider.Root>
          </div>
        {/if}
      </div>
    </Card.Content>
  </Card.Root>
{/if}
