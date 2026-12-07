<script lang="ts" module>
  import type { Snippet } from "svelte";

  import type { Mixer } from "$lib/registry/hooks/use-mixer.svelte.js";
  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";
  import type { ChannelStripStatusTone } from "$lib/registry/ui/channel-strip/index.js";

  export interface MixerSourceStripProps {
    id: string;
    title: string;
    description?: string | Snippet;
    icon: Snippet;
    accent?: string;
    mixer: Mixer;
    meter: FrameSource<MeterFrame>;
    status?: { label: string; tone: ChannelStripStatusTone };
    /** Buttons in the header. */
    actions?: Snippet;
    /** A ChannelStripNotice, shown under the strip. */
    notice?: Snippet;
    /** Show the monitor toggle. Default true. */
    monitorable?: boolean;
    disabled?: boolean;
  }
</script>

<script lang="ts">
  import HeadphonesIcon from "phosphor-svelte/lib/HeadphonesIcon";

  import { formatDb } from "$lib/registry/lib/audio/decibels.js";
  import * as ChannelStrip from "$lib/registry/ui/channel-strip/index.js";
  import {
    MonitorToggle,
    MuteToggle,
    SoloToggle,
  } from "$lib/registry/ui/channel-toggle/index.js";
  import * as Fader from "$lib/registry/ui/fader/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  let {
    id,
    title,
    description,
    icon,
    accent,
    mixer,
    meter,
    status,
    actions,
    notice,
    monitorable = true,
    disabled = false,
  }: MixerSourceStripProps = $props();

  const channel = $derived(mixer.channel(id));
</script>

{#if channel}
  <ChannelStrip.Root
    {accent}
    dimmed={mixer.isDimmed(id)}
    {disabled}
    muted={channel.muted}
    solo={channel.solo}
  >
    <ChannelStrip.Header>
      <ChannelStrip.Icon>{@render icon()}</ChannelStrip.Icon>
      <ChannelStrip.Text>
        <ChannelStrip.Title>{title}</ChannelStrip.Title>
        {#if description}
          <ChannelStrip.Description>
            {#if typeof description === "string"}
              {description}
            {:else}
              {@render description()}
            {/if}
          </ChannelStrip.Description>
        {/if}
      </ChannelStrip.Text>
      {#if status}
        <ChannelStrip.Status tone={status.tone}>
          {status.label}
        </ChannelStrip.Status>
      {/if}
      {#if actions}
        <ChannelStrip.Actions>{@render actions()}</ChannelStrip.Actions>
      {/if}
    </ChannelStrip.Header>
    <ChannelStrip.Meter>
      <LevelMeter
        aria-label={`${title} level`}
        channelCount={2}
        class="h-full"
        size="sm"
        source={meter}
      />
    </ChannelStrip.Meter>
    <ChannelStrip.Fader>
      <Fader.Root
        aria-label={`${title} volume`}
        max={12}
        min={-60}
        onValueChange={(gainDb) => mixer.setGain(id, gainDb)}
        silenceAtMin
        size="sm"
        taper="audio"
        value={channel.gainDb}
      >
        <Fader.Track>
          <Fader.Range />
          <Fader.Thumb />
        </Fader.Track>
      </Fader.Root>
    </ChannelStrip.Fader>
    <ChannelStrip.Value>
      {formatDb(channel.gainDb, { floorDb: -60 })}
    </ChannelStrip.Value>
    <ChannelStrip.Controls>
      <MuteToggle
        aria-label={`Mute ${title}`}
        onPressedChange={(muted) => mixer.setMuted(id, muted)}
        pressed={channel.muted}
        size="sm"
      >
        M
      </MuteToggle>
      <SoloToggle
        aria-label={`Solo ${title}`}
        onPressedChange={(solo) => mixer.setSolo(id, solo)}
        pressed={channel.solo}
        size="sm"
      >
        S
      </SoloToggle>
      {#if monitorable}
        <MonitorToggle
          aria-label={`Monitor ${title}`}
          onPressedChange={(monitor) => mixer.setMonitor(id, monitor)}
          pressed={channel.monitor}
          size="sm"
        >
          <HeadphonesIcon />
        </MonitorToggle>
      {/if}
    </ChannelStrip.Controls>
    {@render notice?.()}
  </ChannelStrip.Root>
{/if}
