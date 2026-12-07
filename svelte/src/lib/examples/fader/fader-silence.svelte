<script lang="ts">
  import * as Fader from "$lib/registry/ui/fader/index.js";

  let volumeDb = $state(-10);
</script>

<Fader.Root
  class="max-w-sm"
  max={6}
  min={-80}
  onValueChange={(value) => (volumeDb = value)}
  silenceAtMin
  taper="audio"
  value={volumeDb}
>
  <div class="flex items-center justify-between">
    <Fader.Label>Output</Fader.Label>
    <Fader.Value />
  </div>
  <Fader.Track>
    <Fader.Range />
    <Fader.Thumb />
  </Fader.Track>
  <Fader.Scale ticks={[6, 0, -10, -20, -40, -80]} />
</Fader.Root>
