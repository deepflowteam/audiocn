<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import * as Fader from "$lib/registry/ui/fader/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  let gainDb = $state(0);
  const signal = useDemoSignal(() => ({ channels: 2, gainDb, kind: "music" }));
</script>

<Fader.Root
  aria-label="Program gain"
  class="h-64 flex-col items-center"
  max={6}
  min={-60}
  onValueChange={(value) => (gainDb = value)}
  orientation="vertical"
  size="lg"
  value={gainDb}
  variant="console"
>
  <Fader.Value />
  <Fader.Track class="w-6 overflow-visible bg-transparent">
    <LevelMeter
      aria-label="Program level"
      class="absolute inset-0 h-full min-h-0"
      maxDb={6}
      orientation="vertical"
      size="sm"
      source={signal.meter}
    />
    <Fader.Thumb />
  </Fader.Track>
</Fader.Root>
