<script lang="ts" module>
  import type { Mixer } from "$lib/registry/hooks/use-mixer.svelte.js";
  import type {
    FrameSource,
    MeterFrame,
  } from "$lib/registry/lib/audio/types.js";

  export interface MixerMasterStripProps {
    mixer: Mixer;
    meter: FrameSource<MeterFrame>;
  }

  const CHANNELS = [0, 1];
</script>

<script lang="ts">
  import SpeakerHighIcon from "phosphor-svelte/lib/SpeakerHighIcon";

  import { formatDb } from "$lib/registry/lib/audio/decibels.js";
  import * as ChannelStrip from "$lib/registry/ui/channel-strip/index.js";
  import { MuteToggle } from "$lib/registry/ui/channel-toggle/index.js";
  import * as Fader from "$lib/registry/ui/fader/index.js";
  import * as LevelMeter from "$lib/registry/ui/level-meter/index.js";

  let { mixer, meter }: MixerMasterStripProps = $props();
</script>

<ChannelStrip.Root muted={mixer.master.muted} variant="master">
  <ChannelStrip.Header>
    <ChannelStrip.Icon>
      <SpeakerHighIcon />
    </ChannelStrip.Icon>
    <ChannelStrip.Text>
      <ChannelStrip.Title>Master</ChannelStrip.Title>
      <ChannelStrip.Description>Mix output</ChannelStrip.Description>
    </ChannelStrip.Text>
  </ChannelStrip.Header>
  <ChannelStrip.Meter>
    <LevelMeter.Root aria-label="Master level" class="h-full" source={meter}>
      <LevelMeter.Channels>
        {#each CHANNELS as index (index)}
          <LevelMeter.Channel {index}>
            <LevelMeter.Track>
              <LevelMeter.Bar />
              <LevelMeter.Hold />
            </LevelMeter.Track>
          </LevelMeter.Channel>
        {/each}
      </LevelMeter.Channels>
      <LevelMeter.Clip showCount />
    </LevelMeter.Root>
  </ChannelStrip.Meter>
  <ChannelStrip.Fader>
    <Fader.Root
      aria-label="Master volume"
      max={6}
      min={-60}
      onValueChange={(value) => mixer.setMasterGain(value)}
      silenceAtMin
      size="sm"
      taper="audio"
      value={mixer.master.gainDb}
    >
      <Fader.Track>
        <Fader.Range />
        <Fader.Thumb />
      </Fader.Track>
    </Fader.Root>
  </ChannelStrip.Fader>
  <ChannelStrip.Value>
    {formatDb(mixer.master.gainDb, { floorDb: -60 })}
  </ChannelStrip.Value>
  <ChannelStrip.Controls>
    <MuteToggle
      aria-label="Mute master"
      onPressedChange={(value) => mixer.setMasterMuted(value)}
      pressed={mixer.master.muted}
      size="sm"
    >
      M
    </MuteToggle>
  </ChannelStrip.Controls>
</ChannelStrip.Root>
