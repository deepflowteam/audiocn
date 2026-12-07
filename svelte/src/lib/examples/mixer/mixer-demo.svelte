<script lang="ts">
  import DesktopIcon from "phosphor-svelte/lib/DesktopIcon";
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";
  import MusicNotesIcon from "phosphor-svelte/lib/MusicNotesIcon";
  import SpeakerHighIcon from "phosphor-svelte/lib/SpeakerHighIcon";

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

  import { useDemoMixer } from "../_shared/use-demo-mixer.svelte.js";

  const channels = [
    { icon: MicrophoneIcon, id: "mic", kind: "speech", title: "Microphone" },
    {
      channels: 2,
      icon: DesktopIcon,
      id: "system",
      kind: "noise",
      title: "System audio",
    },
    {
      channels: 2,
      icon: MusicNotesIcon,
      id: "music",
      kind: "music",
      title: "Music",
    },
  ] as const;

  const mixer = useMixer(() => ({
    channels: channels.map(({ id }) => ({ id })),
  }));
  const demo = useDemoMixer(channels, () => mixer.state);
  const audible = $derived(channels.some(({ id }) => mixer.isAudible(id)));
</script>

<Mixer.Root class="w-full max-w-2xl">
  <Mixer.Header>
    <Mixer.Title>Audio mixer</Mixer.Title>
  </Mixer.Header>
  <Mixer.Channels>
    {#each channels as { icon: Icon, id, title } (id)}
      {@const channel = mixer.channel(id)}
      {#if channel}
        <ChannelStrip.Root
          dimmed={mixer.isDimmed(id)}
          muted={channel.muted}
          solo={channel.solo}
        >
          <ChannelStrip.Header>
            <ChannelStrip.Icon><Icon /></ChannelStrip.Icon>
            <ChannelStrip.Text>
              <ChannelStrip.Title>{title}</ChannelStrip.Title>
            </ChannelStrip.Text>
          </ChannelStrip.Header>
          <ChannelStrip.Meter>
            <LevelMeter
              aria-label={`${title} level`}
              ballistics={mixer.isAudible(id) ? undefined : "instant"}
              size="sm"
              source={demo.sources[id]}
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
  <Mixer.Separator />
  <Mixer.Master>
    <ChannelStrip.Root variant="master">
      <ChannelStrip.Header>
        <ChannelStrip.Icon>
          <SpeakerHighIcon />
        </ChannelStrip.Icon>
        <ChannelStrip.Title>Master</ChannelStrip.Title>
      </ChannelStrip.Header>
      <ChannelStrip.Meter>
        <LevelMeter
          aria-label="Master level"
          ballistics={audible ? undefined : "instant"}
          channelCount={2}
          size="sm"
          source={demo.master}
        />
      </ChannelStrip.Meter>
      <ChannelStrip.Fader>
        <Fader
          aria-label="Master volume"
          onValueChange={(value) => mixer.setMasterGain(value)}
          size="sm"
          value={mixer.master.gainDb}
        />
      </ChannelStrip.Fader>
    </ChannelStrip.Root>
  </Mixer.Master>
</Mixer.Root>
