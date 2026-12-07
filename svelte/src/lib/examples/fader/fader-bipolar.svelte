<script lang="ts">
  import * as Fader from "$lib/registry/ui/fader/index.js";

  let gainDb = $state(0);
</script>

<Fader.Root
  class="max-w-sm"
  max={24}
  min={-24}
  onValueChange={(value) => (gainDb = value)}
  origin={0}
  step={1}
  value={gainDb}
>
  <div class="flex items-center justify-between">
    <Fader.Label>Input gain</Fader.Label>
    <Fader.Value editable />
  </div>
  <Fader.Track>
    <Fader.Range />
    <Fader.Thumb />
  </Fader.Track>
  <Fader.Scale ticks={[-24, -12, 0, 12, 24]} />
</Fader.Root>
