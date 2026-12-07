<!-- React's usePlayerButton: the shared button of the transport parts. -->
<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface AudioPlayerButtonProps extends WithElementRef<
    HTMLButtonAttributes,
    HTMLButtonElement
  > {
    /**
     * Render your own element instead of the `<button>`: spread `props` on it
     * and render `content` (your children, or the label) inside it. The
     * counterpart of React's `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown>; content: Snippet }]>;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { buttonClass, stateAttributes } from "./context.js";

  let {
    dataSlot,
    label,
    action,
    state,
    disabled,
    ref = $bindable(null),
    child,
    class: className,
    children,
    onclick,
    ...restProps
  }: AudioPlayerButtonProps & {
    /** The `data-slot`, from Base UI's state. */
    dataSlot: string;
    label: string;
    action: () => void;
    state?: Record<string, boolean>;
  } = $props();

  // Base UI's order: state attributes, then the part's props, then the
  // caller's, with the caller's click handler first.
  const mergedProps = $derived({
    ...stateAttributes({ slot: dataSlot, ...state }),
    "aria-label": label,
    class: cn(buttonClass, !children && "w-auto px-2.5", className),
    disabled,
    type: "button" as const,
    ...restProps,
    onclick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
      onclick?.(event);
      action();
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
