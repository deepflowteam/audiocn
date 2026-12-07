<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import * as LevelMeter from "$lib/registry/ui/level-meter/index.js";

  const signal = useDemoSignal(() => ({ kind: "speech", seed: 7 }));
</script>

<LevelMeter.Root
  aria-label="Voice level"
  class="max-w-md"
  size="lg"
  source={signal.meter}
>
  <LevelMeter.Channels>
    <LevelMeter.Channel>
      <LevelMeter.Track>
        <LevelMeter.Bar class="opacity-40" measure="peak" />
        <LevelMeter.Bar measure="rms" />
        <LevelMeter.Hold />
      </LevelMeter.Track>
    </LevelMeter.Channel>
    <LevelMeter.Scale />
  </LevelMeter.Channels>
</LevelMeter.Root>
