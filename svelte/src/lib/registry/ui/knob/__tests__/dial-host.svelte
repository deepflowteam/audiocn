<script lang="ts">
  import type { KnobCapVariant } from "../context.js";
  import DialProvider from "../dial-provider.svelte";
  import KnobCap from "../knob-cap.svelte";
  import KnobPointer from "../knob-pointer.svelte";

  interface Props {
    angle?: number;
    onCapRadiusChange?: (radius: number | null) => void;
    cap?: KnobCapVariant | null;
    pointer?: boolean;
    /** False draws the parts outside any dial. */
    provider?: boolean;
  }

  let {
    angle = 0,
    onCapRadiusChange,
    cap = null,
    pointer = false,
    provider = true,
  }: Props = $props();
</script>

{#snippet parts()}
  {#if cap}
    <KnobCap variant={cap} />
  {/if}
  {#if pointer}
    <KnobPointer />
  {/if}
{/snippet}

<svg>
  {#if provider}
    <DialProvider {angle} {onCapRadiusChange}>
      {@render parts()}
    </DialProvider>
  {:else}
    {@render parts()}
  {/if}
</svg>
