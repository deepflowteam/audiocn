<script lang="ts">
  import * as TempoControl from "$lib/registry/ui/tempo-control/index.js";

  let bpm = $state(96);
</script>

<div class="flex flex-col items-center gap-3">
  <TempoControl.Root
    onValueChange={(next) => {
      bpm = next;
    }}
    value={bpm}
  >
    <TempoControl.Input />
    <TempoControl.Tap>Tap tempo</TempoControl.Tap>
  </TempoControl.Root>
  <span class="text-sm text-muted-foreground tabular-nums">
    Beat duration: {Math.round(60_000 / bpm)} ms
  </span>
</div>
