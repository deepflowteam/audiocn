<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface ParameterSliderResetProps extends WithElementRef<
    HTMLButtonAttributes,
    HTMLButtonElement
  > {
    /**
     * Render your own element instead of the `<button>`: spread `props` on it
     * and render `content` (the label) inside it. The counterpart of React's
     * `render` prop.
     */
    child?: Snippet<
      [{ props: Record<string, unknown>; content: Snippet; modified: boolean }]
    >;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useParameterSlider } from "./context.js";

  let {
    ref = $bindable(null),
    child,
    class: className,
    children,
    onclick,
    ...restProps
  }: ParameterSliderResetProps = $props();

  const slider = useParameterSlider("ParameterSliderReset");
  const modified = $derived(slider.value !== slider.resetValue);

  const mergedProps = $derived({
    "aria-label": "Reset",
    class: cn(
      "inline-flex h-6 items-center rounded-md px-1.5 text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-0",
      className
    ),
    "data-modified": modified ? "" : undefined,
    "data-slot": "parameter-slider-reset",
    disabled: slider.disabled || !modified,
    type: "button" as const,
    ...restProps,
    onclick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
      onclick?.(event);
      slider.change(slider.resetValue, { reason: "reset" });
      slider.commit(slider.resetValue);
    },
  });
</script>

{#snippet content()}
  {#if children}{@render children()}{:else}Reset{/if}
{/snippet}

{#if child}
  {@render child({ content, modified, props: mergedProps })}
{:else}
  <button bind:this={ref} {...mergedProps}>
    {@render content()}
  </button>
{/if}
