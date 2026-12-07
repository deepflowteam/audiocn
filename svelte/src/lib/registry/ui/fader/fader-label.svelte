<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  /** The label's id comes from the fader, as in Base UI's Slider.Label. */
  export type FaderLabelProps = WithElementRef<
    Omit<HTMLAttributes<HTMLDivElement>, "id">
  >;
</script>

<script lang="ts">
  import { onDestroy } from "svelte";

  import { cn } from "$lib/utils.js";

  import { useFader } from "./context.js";

  const id = $props.id();

  let {
    ref = $bindable(null),
    class: className,
    children,
    onclick,
    onpointerdown,
    ...restProps
  }: FaderLabelProps = $props();

  const fader = useFader("FaderLabel");

  // Names the fader's group and its thumb.
  fader.setLabelId(id);
  onDestroy(() => {
    fader.setLabelId(undefined);
  });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  bind:this={ref}
  class={cn("text-sm font-medium", className)}
  data-disabled={fader.disabled ? "" : undefined}
  data-dragging={fader.dragging ? "" : undefined}
  data-orientation={fader.orientation}
  data-slot="fader-label"
  {id}
  {...restProps}
  onclick={(event) => {
    onclick?.(event);
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("button,input,select,textarea")) {
      return;
    }
    // Clicking the label moves focus to the thumb, like a native label.
    event.currentTarget
      .closest("[data-slot='fader']")
      ?.querySelector<HTMLElement>("[role='slider']")
      ?.focus();
  }}
  onpointerdown={(event) => {
    onpointerdown?.(event);
    // Keeps a double click from selecting the label's text.
    event.preventDefault();
  }}
>
  {@render children?.()}
</div>
