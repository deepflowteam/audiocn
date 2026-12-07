<script lang="ts">
  import DesktopIcon from "phosphor-svelte/lib/DesktopIcon";
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";
  import MusicNotesIcon from "phosphor-svelte/lib/MusicNotesIcon";

  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import type { DemoSignalKind } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { useMixer } from "$lib/registry/hooks/use-mixer.svelte.js";
  import { formatDb } from "$lib/registry/lib/audio/decibels.js";
  import * as ChannelStrip from "$lib/registry/ui/channel-strip/index.js";
  import {
    MuteToggle,
    SoloToggle,
  } from "$lib/registry/ui/channel-toggle/index.js";
  import { Fader } from "$lib/registry/ui/fader/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  const INITIAL_CHANNELS = [{ id: "mic" }, { id: "music" }, { id: "game" }];

  const STRIPS: {
    id: string;
    title: string;
    icon: typeof MicrophoneIcon;
    accent: string;
    kind: DemoSignalKind;
    seed?: number;
  }[] = [
    {
      accent: "var(--chart-2)",
      icon: MicrophoneIcon,
      id: "mic",
      kind: "speech",
      title: "Mic",
    },
    {
      accent: "var(--chart-1)",
      icon: MusicNotesIcon,
      id: "music",
      kind: "music",
      title: "Music",
    },
    {
      accent: "var(--chart-4)",
      icon: DesktopIcon,
      id: "game",
      kind: "noise",
      seed: 3,
      title: "Game",
    },
  ];

  const mixer = useMixer(() => ({ channels: INITIAL_CHANNELS }));
  // React's Strip component calls useDemoSignal; the strips are a fixed list
  // here, so their signals are made up front.
  const signals = Object.fromEntries(
    STRIPS.map(({ id, kind, seed }) => [
      id,
      useDemoSignal(() => ({
        channels: 2,
        gainDb: mixer.channel(id)?.gainDb,
        kind,
        playing: mixer.isAudible(id),
        seed,
      })),
    ])
  );
</script>

<div class="flex h-96 max-w-full gap-3 overflow-x-auto">
  {#each STRIPS as strip (strip.id)}
    {@const channel = mixer.channel(strip.id)}
    {#if channel}
      <ChannelStrip.Root
        accent={strip.accent}
        dimmed={mixer.isDimmed(strip.id)}
        muted={channel.muted}
        orientation="vertical"
        solo={channel.solo}
        variant="card"
      >
        <ChannelStrip.Header>
          <ChannelStrip.Icon><strip.icon /></ChannelStrip.Icon>
          <ChannelStrip.Title>{strip.title}</ChannelStrip.Title>
        </ChannelStrip.Header>
        <ChannelStrip.Meter>
          <LevelMeter
            aria-label={`${strip.title} level`}
            ballistics={mixer.isAudible(strip.id) ? undefined : "instant"}
            channelCount={2}
            class="h-full"
            size="sm"
            source={signals[strip.id]?.meter}
          />
        </ChannelStrip.Meter>
        <ChannelStrip.Fader>
          <Fader
            aria-label={`${strip.title} volume`}
            onValueChange={(gainDb) => mixer.setGain(strip.id, gainDb)}
            size="sm"
            taper="audio"
            value={channel.gainDb}
          />
        </ChannelStrip.Fader>
        <ChannelStrip.Value>{formatDb(channel.gainDb)}</ChannelStrip.Value>
        <ChannelStrip.Controls>
          <MuteToggle
            aria-label={`Mute ${strip.title}`}
            onPressedChange={(muted) => mixer.setMuted(strip.id, muted)}
            pressed={channel.muted}
            size="sm"
          >
            M
          </MuteToggle>
          <SoloToggle
            aria-label={`Solo ${strip.title}`}
            onPressedChange={(solo) => mixer.setSolo(strip.id, solo)}
            pressed={channel.solo}
            size="sm"
          >
            S
          </SoloToggle>
        </ChannelStrip.Controls>
      </ChannelStrip.Root>
    {/if}
  {/each}
</div>
