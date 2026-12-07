<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface FaderResetProps extends WithElementRef<
    HTMLButtonAttributes,
    HTMLButtonElement
  > {
    /**
     * Render your own element instead of the `<button>`: spread `props` on
     * it. The counterpart of React's `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown> }]>;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useFader } from "./context.js";

  let {
    ref = $bindable(null),
    child,
    class: className,
    children,
    onclick,
    ...restProps
  }: FaderResetProps = $props();

  const fader = useFader("FaderReset");
  const modified = $derived(fader.value !== fader.resetValue);

  const mergedProps = $derived({
    "aria-label": "Reset",
    class: cn(
      "inline-flex h-6 items-center rounded-md px-1.5 text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-0",
      className
    ),
    "data-modified": modified ? "" : undefined,
    "data-slot": "fader-reset",
    disabled: fader.disabled || !modified,
    type: "button" as const,
    ...restProps,
    onclick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
      onclick?.(event);
      fader.change(fader.resetValue, { reason: "reset" });
      fader.commit(fader.resetValue);
    },
  });
</script>

{#if child}
  {@render child({ props: mergedProps })}
{:else}
  <button bind:this={ref} {...mergedProps}>
    {#if children}{@render children()}{:else}Reset{/if}
  </button>
{/if}
