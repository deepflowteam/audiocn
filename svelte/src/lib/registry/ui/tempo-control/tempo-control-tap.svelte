<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface TempoControlTapProps extends WithElementRef<
    HTMLButtonAttributes,
    HTMLButtonElement
  > {
    /**
     * Render your own element instead of the `<button>`, a sound pad for
     * example: spread `props` on it and render `content` (the label) inside
     * it. The counterpart of React's `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown>; content: Snippet }]>;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useTempoControl } from "./context.js";

  type ButtonEvent<E extends Event> = E & { currentTarget: HTMLButtonElement };

  let {
    ref = $bindable(null),
    child,
    class: className,
    children,
    disabled: disabledProp,
    onclick,
    onkeydown,
    ...restProps
  }: TempoControlTapProps = $props();

  const tempo = useTempoControl();

  const mergedProps = $derived({
    "aria-label": "Tap tempo",
    class: cn(
      "inline-flex h-(--tempo-height) shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium transition-[background-color,box-shadow,transform,scale] outline-none select-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-[0.98] active:bg-muted disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none motion-reduce:active:scale-100",
      className
    ),
    "data-slot": "tempo-control-tap",
    disabled: tempo.disabled || tempo.readOnly || (disabledProp ?? false),
    type: "button" as const,
    ...restProps,
    onclick: (event: ButtonEvent<MouseEvent>) => {
      onclick?.(event);
      if (!event.defaultPrevented) {
        tempo.tap(event);
      }
    },
    onkeydown: (event: ButtonEvent<KeyboardEvent>) => {
      onkeydown?.(event);
      // A held key must not tap at the keyboard's repeat rate.
      if (event.repeat && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
      }
    },
  });
</script>

{#snippet content()}
  {#if children}{@render children()}{:else}Tap{/if}
{/snippet}

{#if child}
  {@render child({ content, props: mergedProps })}
{:else}
  <button bind:this={ref} {...mergedProps}>
    {@render content()}
  </button>
{/if}
