<script lang="ts">
  import type { Snippet } from "svelte";

  import { cn } from "$lib/utils.js";

  /** The glass: unlit dots behind, scanlines in front, glowing dotted ink between. */
  let {
    matrix,
    scanlines,
    class: className,
    contentClass,
    children,
  }: {
    matrix: boolean;
    scanlines: boolean;
    class?: string;
    contentClass?: string;
    children?: Snippet;
  } = $props();
</script>

<div
  class={cn(
    "relative isolate overflow-hidden rounded-md bg-(--lcd-display-glass) shadow-(--lcd-display-recess)",
    matrix &&
      "before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle,var(--lcd-display-ink-unlit)_45%,transparent_55%)] before:bg-size-[var(--lcd-display-pitch)_var(--lcd-display-pitch)]",
    "after:pointer-events-none after:absolute after:inset-0 after:bg-[linear-gradient(to_bottom,var(--lcd-display-sheen),transparent_45%)]",
    scanlines &&
      "after:bg-[linear-gradient(to_bottom,var(--lcd-display-sheen),transparent_45%),repeating-linear-gradient(to_bottom,transparent_0_2px,var(--lcd-display-scanline)_2px_3px)]",
    className
  )}
  data-slot="lcd-display-screen"
>
  <div class="drop-shadow-[0_0_3px_var(--lcd-display-glow)]">
    <div
      class={cn(
        "relative",
        matrix &&
          "mask-[radial-gradient(circle,#000_58%,transparent_64%)] mask-size-[var(--lcd-display-pitch)_var(--lcd-display-pitch)]",
        contentClass
      )}
      data-slot="lcd-display-content"
    >
      {@render children?.()}
    </div>
  </div>
</div>
