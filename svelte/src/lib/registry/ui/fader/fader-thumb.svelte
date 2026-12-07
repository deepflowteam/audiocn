<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type FaderThumbProps = WithElementRef<
    Omit<HTMLAttributes<HTMLDivElement>, "onkeydown">
  >;
</script>

<script lang="ts">
  import { Slider } from "bits-ui";

  import { cn } from "$lib/utils.js";

  import { thumbVariants, useFader } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    style,
    ondblclick,
    children,
    ...restProps
  }: FaderThumbProps = $props();

  const fader = useFader("FaderThumb");

  // Base UI's placement: centred on the track, at the value along it.
  const placement = $derived(
    fader.orientation === "vertical"
      ? `bottom: ${fader.position * 100}%; left: 50%; translate: -50% 50%;`
      : `inset-inline-start: ${fader.position * 100}%; top: 50%; translate: -50% -50%;`
  );
</script>

<Slider.Thumb bind:ref index={0}>
  {#snippet child({ props })}
    <div
      {...props}
      aria-label={fader.ariaLabel}
      aria-labelledby={fader.ariaLabelledBy ??
        (fader.ariaLabel === undefined ? fader.labelId : undefined)}
      aria-valuetext={fader.format(fader.value)}
      class={cn(
        thumbVariants({
          orientation: fader.orientation,
          variant: fader.variant,
        }),
        className
      )}
      data-dragging={fader.dragging ? "" : undefined}
      data-index={0}
      data-slot="fader-thumb"
      style="position: absolute; {placement} {style ?? ''}"
      {...restProps}
      ondblclick={(event) => {
        ondblclick?.(event);
        fader.change(fader.resetValue, { event, reason: "reset" });
        fader.commit(fader.resetValue);
      }}
      onkeydown={(event) => {
        if (!fader.disabled) {
          fader.handleKeyDown(event);
        }
      }}
    >
      {@render children?.()}
    </div>
  {/snippet}
</Slider.Thumb>
