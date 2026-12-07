<script lang="ts">
  import * as Fader from "$lib/registry/ui/fader/index.js";

  const channels = ["Mic", "Music", "Game"];

  let levels = $state<Record<string, number>>({
    Game: -12,
    Mic: 0,
    Music: -18,
  });
</script>

<div class="flex h-64 gap-6">
  {#each channels as channel (channel)}
    <Fader.Root
      class="flex-col items-center"
      onValueChange={(value) => (levels = { ...levels, [channel]: value })}
      orientation="vertical"
      taper="audio"
      value={levels[channel]}
      variant="console"
    >
      <Fader.Value />
      <div class="flex min-h-0 flex-1 gap-1">
        <Fader.Track>
          <Fader.Range />
          <Fader.Thumb />
        </Fader.Track>
        <Fader.Scale />
      </div>
      <Fader.Label class="text-xs text-muted-foreground">
        {channel}
      </Fader.Label>
    </Fader.Root>
  {/each}
</div>
