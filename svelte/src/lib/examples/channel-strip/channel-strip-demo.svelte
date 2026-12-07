<script lang="ts">
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";

  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import * as ChannelStrip from "$lib/registry/ui/channel-strip/index.js";
  import {
    MuteToggle,
    SoloToggle,
  } from "$lib/registry/ui/channel-toggle/index.js";
  import { DbReadout } from "$lib/registry/ui/db-readout/index.js";
  import { Fader } from "$lib/registry/ui/fader/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  let gainDb = $state(0);
  let muted = $state(false);
  let solo = $state(false);
  const signal = useDemoSignal(() => ({
    gainDb,
    kind: "speech",
    playing: !muted,
  }));
</script>

<ChannelStrip.Root class="max-w-2xl" {muted} {solo}>
  <ChannelStrip.Header>
    <ChannelStrip.Icon>
      <MicrophoneIcon />
    </ChannelStrip.Icon>
    <ChannelStrip.Text>
      <ChannelStrip.Title>Microphone</ChannelStrip.Title>
      <ChannelStrip.Description>Shure MV7+</ChannelStrip.Description>
    </ChannelStrip.Text>
    <ChannelStrip.Status tone={muted ? "muted" : "live"}>
      {muted ? "Muted" : "Live"}
    </ChannelStrip.Status>
  </ChannelStrip.Header>
  <ChannelStrip.Meter>
    <LevelMeter
      aria-label="Microphone level"
      ballistics={muted ? "instant" : undefined}
      size="sm"
      source={signal.meter}
    />
  </ChannelStrip.Meter>
  <ChannelStrip.Fader>
    <Fader
      aria-label="Microphone volume"
      onValueChange={(value) => {
        gainDb = value;
      }}
      size="sm"
      value={gainDb}
    />
  </ChannelStrip.Fader>
  <ChannelStrip.Value>
    <DbReadout source={signal.meter} />
  </ChannelStrip.Value>
  <ChannelStrip.Controls>
    <MuteToggle
      onPressedChange={(value) => {
        muted = value;
      }}
      pressed={muted}
      size="sm"
    >
      M
    </MuteToggle>
    <SoloToggle
      onPressedChange={(value) => {
        solo = value;
      }}
      pressed={solo}
      size="sm"
    >
      S
    </SoloToggle>
  </ChannelStrip.Controls>
</ChannelStrip.Root>
