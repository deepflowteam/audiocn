<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";

  const variants = ["solid", "segmented", "gradient"] as const;
  const signal = useDemoSignal(() => ({ channels: 2, kind: "music", seed: 2 }));
</script>

<div class="grid w-full max-w-md gap-5">
  {#each variants as variant (variant)}
    <div class="grid gap-1.5">
      <span class="text-xs text-muted-foreground">{variant}</span>
      <LevelMeter
        aria-label="{variant} meter"
        size="lg"
        source={signal.meter}
        {variant}
      />
    </div>
  {/each}
</div>
