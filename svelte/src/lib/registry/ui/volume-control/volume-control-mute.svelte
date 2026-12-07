<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface VolumeControlMuteProps extends WithElementRef<
    HTMLButtonAttributes,
    HTMLButtonElement
  > {
    /**
     * Render your own element instead of the `<button>`: spread `props` on it
     * and render `content` (your children, or the Mute/Unmute text) inside
     * it. The counterpart of React's `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown>; content: Snippet }]>;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useVolumeControl } from "./context.js";

  let {
    ref = $bindable(null),
    child,
    class: className,
    children,
    onclick,
    ...restProps
  }: VolumeControlMuteProps = $props();

  const control = useVolumeControl("VolumeControlMute");
  const label = $derived(control.muted ? "Unmute" : "Mute");

  const mergedProps = $derived({
    "aria-label": label,
    "aria-pressed": control.muted,
    class: cn(
      "inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
      !children && "w-auto px-2",
      className
    ),
    "data-level": control.level,
    "data-muted": control.muted ? "" : undefined,
    "data-slot": "volume-control-mute",
    disabled: control.disabled,
    type: "button" as const,
    ...restProps,
    onclick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
      onclick?.(event);
      control.toggleMuted();
    },
  });
</script>

{#snippet content()}
  {#if children}
    {@render children()}
  {:else}
    <span class="text-xs">{label}</span>
  {/if}
{/snippet}

{#if child}
  {@render child({ content, props: mergedProps })}
{:else}
  <button bind:this={ref} {...mergedProps}>
    {@render content()}
  </button>
{/if}
