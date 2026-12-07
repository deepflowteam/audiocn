<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import * as LevelMeter from "$lib/registry/ui/level-meter/index.js";

  const channels = [0, 1];
  const signal = useDemoSignal(() => ({ channels: 2, kind: "music", seed: 4 }));
</script>

<LevelMeter.Root
  aria-label="Program level"
  class="h-56"
  orientation="vertical"
  size="lg"
  source={signal.meter}
>
  <LevelMeter.Channels>
    {#each channels as index (index)}
      <LevelMeter.Channel {index}>
        <LevelMeter.Track>
          <LevelMeter.Bar />
          <LevelMeter.Hold />
        </LevelMeter.Track>
      </LevelMeter.Channel>
    {/each}
    <LevelMeter.Scale />
  </LevelMeter.Channels>
  <LevelMeter.Value />
</LevelMeter.Root>
