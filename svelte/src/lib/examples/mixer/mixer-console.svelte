<script lang="ts">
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
  import * as Mixer from "$lib/registry/ui/mixer/index.js";

  const CHANNEL_COUNT = 16;
  const KINDS: DemoSignalKind[] = ["speech", "music", "noise", "music"];

  const CHANNELS = Array.from({ length: CHANNEL_COUNT }, (_, index) => ({
    id: `input-${index + 1}`,
    kind: KINDS[index % KINDS.length] ?? "music",
    seed: index + 1,
    title: `In ${index + 1}`,
  }));

  const INITIAL_CHANNELS = CHANNELS.map(({ id }) => ({ id }));

  const mixer = useMixer(() => ({ channels: INITIAL_CHANNELS }));
  // React's ConsoleStrip component calls useDemoSignal; the channels are a
  // fixed list here, so their signals are made up front.
  const signals = Object.fromEntries(
    CHANNELS.map(({ id, kind, seed }) => [
      id,
      useDemoSignal(() => ({
        gainDb: mixer.channel(id)?.gainDb,
        kind,
        playing: mixer.isAudible(id),
        seed,
      })),
    ])
  );
</script>

<Mixer.Root class="w-full" orientation="vertical">
  <Mixer.Header>
    <Mixer.Title>Console</Mixer.Title>
  </Mixer.Header>
  <Mixer.Channels>
    {#each CHANNELS as { id, title } (id)}
      {@const channel = mixer.channel(id)}
      {#if channel}
        <ChannelStrip.Root
          dimmed={mixer.isDimmed(id)}
          muted={channel.muted}
          solo={channel.solo}
        >
          <ChannelStrip.Header>
            <ChannelStrip.Title>{title}</ChannelStrip.Title>
          </ChannelStrip.Header>
          <ChannelStrip.Meter>
            <LevelMeter
              aria-label={`${title} level`}
              ballistics={mixer.isAudible(id) ? undefined : "instant"}
              size="sm"
              source={signals[id]?.meter}
            />
          </ChannelStrip.Meter>
          <ChannelStrip.Fader>
            <Fader
              aria-label={`${title} volume`}
              onValueChange={(gainDb) => mixer.setGain(id, gainDb)}
              size="sm"
              value={channel.gainDb}
            />
          </ChannelStrip.Fader>
          <ChannelStrip.Value>{formatDb(channel.gainDb)}</ChannelStrip.Value>
          <ChannelStrip.Controls>
            <MuteToggle
              onPressedChange={(muted) => mixer.setMuted(id, muted)}
              pressed={channel.muted}
              size="sm"
            >
              M
            </MuteToggle>
            <SoloToggle
              onPressedChange={(solo) => mixer.setSolo(id, solo)}
              pressed={channel.solo}
              size="sm"
            >
              S
            </SoloToggle>
          </ChannelStrip.Controls>
        </ChannelStrip.Root>
      {/if}
    {/each}
  </Mixer.Channels>
</Mixer.Root>
