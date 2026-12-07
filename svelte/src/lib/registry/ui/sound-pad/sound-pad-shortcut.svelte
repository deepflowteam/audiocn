<script lang="ts" module>
  import type { ComponentProps } from "svelte";

  import type { Kbd } from "$lib/registry/ui/kbd/index.js";

  export type SoundPadShortcutProps = ComponentProps<typeof Kbd>;
</script>

<script lang="ts">
  import { Kbd as KbdComponent } from "$lib/registry/ui/kbd/index.js";
  import { cn } from "$lib/utils.js";

  import { useSoundPad } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: SoundPadShortcutProps = $props();

  const pad = useSoundPad();
</script>

{#if children || pad.hotkey}
  <KbdComponent
    bind:ref
    class={cn("absolute top-2 right-2 uppercase", className)}
    data-slot="sound-pad-shortcut"
    {...restProps}
  >
    {#if children}
      {@render children()}
    {:else}
      {pad.hotkey}
    {/if}
  </KbdComponent>
{/if}
