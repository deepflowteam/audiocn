<script lang="ts">
  import DesktopIcon from "phosphor-svelte/lib/DesktopIcon";
  import MicrophoneSlashIcon from "phosphor-svelte/lib/MicrophoneSlashIcon";
  import WarningIcon from "phosphor-svelte/lib/WarningIcon";

  import { Button } from "$lib/registry/ui/button/index.js";
  import * as ChannelStrip from "$lib/registry/ui/channel-strip/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";
</script>

<div class="grid w-full max-w-2xl gap-3">
  <ChannelStrip.Root disabled>
    <ChannelStrip.Header>
      <ChannelStrip.Icon>
        <MicrophoneSlashIcon />
      </ChannelStrip.Icon>
      <ChannelStrip.Text>
        <ChannelStrip.Title>Microphone</ChannelStrip.Title>
      </ChannelStrip.Text>
      <ChannelStrip.Status tone="error">Blocked</ChannelStrip.Status>
    </ChannelStrip.Header>
    <ChannelStrip.Meter>
      <LevelMeter aria-label="Microphone level" size="sm" />
    </ChannelStrip.Meter>
    <ChannelStrip.Notice variant="destructive">
      Microphone access is blocked. Allow it in your browser's site settings.
    </ChannelStrip.Notice>
  </ChannelStrip.Root>
  <ChannelStrip.Root>
    <ChannelStrip.Header>
      <ChannelStrip.Icon>
        <DesktopIcon />
      </ChannelStrip.Icon>
      <ChannelStrip.Text>
        <ChannelStrip.Title>System audio</ChannelStrip.Title>
      </ChannelStrip.Text>
      <ChannelStrip.Status tone="warning">Paused</ChannelStrip.Status>
    </ChannelStrip.Header>
    <ChannelStrip.Meter>
      <LevelMeter aria-label="System audio level" size="sm" />
    </ChannelStrip.Meter>
    <ChannelStrip.Notice variant="warning">
      <WarningIcon />
      <span class="flex-1">
        Paused to prevent an echo from your own stream.
      </span>
      <Button size="xs" variant="outline">Resume</Button>
    </ChannelStrip.Notice>
  </ChannelStrip.Root>
</div>
