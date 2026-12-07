<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLLiAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface TrackListItemProps extends WithElementRef<
    HTMLLiAttributes,
    HTMLLIElement
  > {
    /** The current track. */
    active?: boolean;
    /** The current track, playing. */
    playing?: boolean;
    disabled?: boolean;
    /** Click, Enter or Space. */
    onSelect?: () => void;
    /**
     * Render your own element instead of the `<li>`: spread `props` on it and
     * render `content` (the children) inside it. The counterpart of React's
     * `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown>; content: Snippet }]>;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { setTrackListItem } from "./context.js";

  let {
    active = false,
    playing = false,
    disabled = false,
    onSelect,
    ref = $bindable(null),
    child,
    class: className,
    children,
    onclick,
    onkeydown,
    ...restProps
  }: TrackListItemProps = $props();

  setTrackListItem({
    get active() {
      return active;
    },
    get playing() {
      return playing;
    },
  });

  // Like Base UI's mergeProps: the caller's handler runs first, then the item's.
  const handleClick = (
    event: MouseEvent & { currentTarget: EventTarget & HTMLLIElement }
  ) => {
    onclick?.(event);
    const interactive = (event.target as HTMLElement).closest(
      "button, a, input"
    );
    if (!disabled && (!interactive || interactive === event.currentTarget)) {
      onSelect?.();
    }
  };

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLLIElement }
  ) => {
    onkeydown?.(event);
    if (event.target !== event.currentTarget || disabled) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.();
    }
  };

  // Base UI's state attributes come first, so the caller's props win.
  const mergedProps = $derived({
    "data-active": active ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    "data-playing": playing ? "" : undefined,
    "data-slot": "track-list-item",
    "aria-current": active ? ("true" as const) : undefined,
    "aria-disabled": disabled || undefined,
    class: cn(
      "group/track-list-item hover:bg-muted/60 focus-visible:ring-ring/30 data-active:bg-muted relative flex min-h-(--track-row-height) cursor-default items-center gap-3 rounded-lg px-2 text-sm transition-colors outline-none focus-visible:ring-3 data-disabled:opacity-50",
      className
    ),
    tabindex: disabled ? -1 : 0,
    ...restProps,
    onclick: handleClick,
    onkeydown: handleKeyDown,
  });
</script>

{#snippet content()}
  {@render children?.()}
{/snippet}

{#if child}
  {@render child({ content, props: mergedProps })}
{:else}
  <li bind:this={ref} {...mergedProps}>
    {@render content()}
  </li>
{/if}
