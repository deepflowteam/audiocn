<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import * as LevelMeter from "$lib/registry/ui/level-meter/index.js";

  const signal = useDemoSignal(() => ({ channels: 2, kind: "music" }));
</script>

<LevelMeter.Root
  aria-label="Program level"
  class="max-w-md"
  source={signal.meter}
>
  <LevelMeter.Channels>
    <LevelMeter.Channel index={0}>
      <LevelMeter.Track>
        <LevelMeter.Bar />
        <LevelMeter.Hold />
      </LevelMeter.Track>
    </LevelMeter.Channel>
    <LevelMeter.Channel index={1}>
      <LevelMeter.Track>
        <LevelMeter.Bar />
        <LevelMeter.Hold />
      </LevelMeter.Track>
    </LevelMeter.Channel>
    <LevelMeter.Scale />
  </LevelMeter.Channels>
  <LevelMeter.Value />
  <LevelMeter.Clip />
</LevelMeter.Root>
