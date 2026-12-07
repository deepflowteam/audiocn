<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import type { DemoSignalKind } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { LcdDisplay } from "$lib/registry/ui/lcd-display/index.js";
  import type {
    LcdDisplayAppearance,
    LcdDisplayVariant,
  } from "$lib/registry/ui/lcd-display/index.js";
  import { LcdMeter } from "$lib/registry/ui/lcd-meter/index.js";

  const INKS = [
    { kind: "music", label: "Drums", seed: 1, variant: "amber" },
    { kind: "speech", label: "Vocal", seed: 2, variant: "green" },
    { kind: "music", label: "Keys", seed: 5, variant: "cyan" },
    // A dark screen in both themes.
    {
      appearance: "dark",
      kind: "music",
      label: "Bass",
      seed: 8,
      variant: "red",
    },
  ] as const satisfies readonly {
    appearance?: LcdDisplayAppearance;
    kind: DemoSignalKind;
    label: string;
    seed: number;
    variant: LcdDisplayVariant;
  }[];

  // One signal per ink, where React renders a component for each.
  const meters = INKS.map((ink) => ({
    ink,
    signal: useDemoSignal(() => ({ kind: ink.kind, seed: ink.seed })),
  }));
</script>

<div class="grid w-full max-w-xl gap-4 sm:grid-cols-2">
  {#each meters as { ink, signal } (ink.variant)}
    <LcdDisplay
      appearance={"appearance" in ink ? ink.appearance : "auto"}
      size="sm"
      variant={ink.variant}
    >
      <LcdMeter aria-label="{ink.label} level" source={signal.meter} />
    </LcdDisplay>
  {/each}
</div>
