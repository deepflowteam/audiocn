<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  import type {
    LcdDisplayAppearance,
    LcdDisplaySize,
    LcdDisplayVariant,
  } from "./context.js";

  export interface LcdDisplayProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>,
    HTMLDivElement
  > {
    /**
     * The ink colour. `primary` follows the theme's `--primary`; the others are
     * fixed hardware inks. Default `primary`.
     */
    variant?: LcdDisplayVariant;
    /**
     * `light` is a backlit screen with dark pixels, `dark` an unlit screen with
     * glowing ink, and `auto` follows the theme. Default `auto`.
     */
    appearance?: LcdDisplayAppearance;
    /** The text size; rows, separator and status follow it. Default `default`. */
    size?: LcdDisplaySize;
    /** Break the text into dots on a `--lcd-display-pitch` grid. Default true. */
    matrix?: boolean;
    /** Faint horizontal scanlines over the glass. Default true. */
    scanlines?: boolean;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { lcdDisplayVariants, setLcdDisplay } from "./context.js";
  import LcdScreen from "./lcd-screen.svelte";

  /**
   * An LCD screen in a bezel: backlit with dark pixels in the light theme, and
   * glowing ink on dark glass in the dark one. Its ink is `--lcd-display-ink`.
   */
  let {
    variant = "primary",
    appearance = "auto",
    size = "default",
    matrix = true,
    scanlines = true,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplayProps = $props();

  setLcdDisplay({
    get appearance() {
      return appearance;
    },
    get matrix() {
      return matrix;
    },
    rootRef: {
      get current() {
        return ref;
      },
    },
    get scanlines() {
      return scanlines;
    },
    get size() {
      return size;
    },
    get variant() {
      return variant;
    },
  });
</script>

<div
  bind:this={ref}
  class={cn(
    lcdDisplayVariants({ appearance, size, variant }),
    "rounded-lg bg-linear-to-b from-(--lcd-display-bezel) to-(--lcd-display-bezel-edge) p-1.5 font-(family-name:--lcd-display-font) leading-none tracking-[0.12em] uppercase shadow-(--lcd-display-bezel-shadow) ring-1 ring-(--lcd-display-bezel-ring)",
    className
  )}
  data-appearance={appearance}
  data-matrix={matrix ? "" : undefined}
  data-size={size}
  data-slot="lcd-display"
  data-variant={variant}
  role="group"
  {...restProps}
>
  <LcdScreen contentClass="flex flex-col px-4 py-2" {matrix} {scanlines}>
    {@render children?.()}
  </LcdScreen>
</div>
