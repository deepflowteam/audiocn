<script lang="ts">
  import * as Fader from "$lib/registry/ui/fader/index.js";

  let gainDb = $state(-6);
</script>

<Fader.Root
  class="max-w-sm"
  onValueChange={(value) => (gainDb = value)}
  value={gainDb}
>
  <div class="flex items-center gap-2">
    <Fader.Label class="mr-auto">Microphone</Fader.Label>
    <Fader.Reset />
    <Fader.Value />
  </div>
  <Fader.Track>
    <Fader.Range />
    <Fader.Thumb />
  </Fader.Track>
  <Fader.Scale />
</Fader.Root>
