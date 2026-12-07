<script lang="ts" module>
  import type { Select as SelectPrimitive } from "bits-ui";

  import type { WithoutChild } from "$lib/utils.js";

  export type LcdDisplaySelectContentProps =
    WithoutChild<SelectPrimitive.ContentProps>;
</script>

<script lang="ts">
  import { Select } from "bits-ui";

  import { cn } from "$lib/utils.js";

  import {
    DEFAULT_CONTEXT,
    lcdDisplayVariants,
    SHARED_VARIABLES,
    useLcdDisplay,
  } from "./context.js";
  import LcdScreen from "./lcd-screen.svelte";

  /** The list of choices, drawn as a small screen in the display's ink. */
  let {
    align = "end",
    alignOffset = 0,
    side = "bottom",
    sideOffset = 8,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplaySelectContentProps = $props();

  const display = useLcdDisplay() ?? DEFAULT_CONTEXT;

  // Copies the display's variables, so a custom ink or font reaches the popup.
  $effect(() => {
    const popup = ref;
    const root = display.rootRef?.current;
    if (!(popup && root)) {
      return;
    }
    const style = getComputedStyle(root);
    for (const name of SHARED_VARIABLES) {
      const value = style.getPropertyValue(name);
      if (value) {
        popup.style.setProperty(name, value);
      }
    }
  });
</script>

<Select.Portal>
  <Select.Content
    bind:ref
    {align}
    {alignOffset}
    class={cn(
      lcdDisplayVariants({
        appearance: display.appearance,
        size: display.size,
        variant: display.variant,
      }),
      "max-h-(--bits-select-content-available-height) min-w-(--bits-select-anchor-width) origin-(--bits-select-content-transform-origin) overflow-y-auto rounded-md bg-(--lcd-display-bezel-edge) p-1 font-(family-name:--lcd-display-font) leading-none tracking-[0.12em] uppercase shadow-xl ring-1 ring-(--lcd-display-bezel-ring) transition-[opacity,scale] duration-100 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
      className
    )}
    data-appearance={display.appearance}
    data-slot="lcd-display-select-content"
    data-variant={display.variant}
    {side}
    {sideOffset}
    {...restProps}
  >
    {#snippet child({ props, wrapperProps })}
      <div {...wrapperProps} class="isolate z-50">
        <div {...props}>
          <LcdScreen
            contentClass="p-1"
            matrix={display.matrix}
            scanlines={display.scanlines}
          >
            <Select.Viewport>
              {@render children?.()}
            </Select.Viewport>
          </LcdScreen>
        </div>
      </div>
    {/snippet}
  </Select.Content>
</Select.Portal>
