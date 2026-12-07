<script lang="ts" module>
  import type { HTMLButtonAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  import type {
    SoundPadMode,
    SoundPadSize,
    SoundPadVariant,
  } from "./context.js";

  export interface SoundPadProps extends WithElementRef<
    Omit<HTMLButtonAttributes, "ontoggle">,
    HTMLButtonElement
  > {
    onTrigger?: () => void;
    onStop?: () => void;
    playing?: boolean;
    /** How presses map to trigger and stop. Default `one-shot`. */
    mode?: SoundPadMode;
    /** Active when the grid enables hotkeys. */
    hotkey?: string;
    /** The sound is not ready yet. */
    loading?: boolean;
    /** A CSS colour for the pad. */
    accent?: string;
    variant?: SoundPadVariant;
    size?: SoundPadSize;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { cn } from "$lib/utils.js";

  import { setSoundPad, soundPadVariants, useSoundPadGrid } from "./context.js";

  let {
    onTrigger,
    onStop,
    playing = false,
    mode = "one-shot",
    hotkey,
    loading = false,
    accent,
    variant = "default",
    size = "default",
    disabled,
    ref = $bindable(null),
    class: className,
    style,
    onpointerdown,
    onpointerup,
    onpointerleave,
    onclick,
    onkeydown,
    onkeyup,
    children,
    ...restProps
  }: SoundPadProps = $props();

  const grid = useSoundPadGrid();
  let pressed = $state(false);
  const inactive = $derived(Boolean(disabled) || loading);
  const holding = $derived(mode === "hold");

  // Read props at call time, so the grid's hotkeys always see the latest.
  const press = () => {
    pressed = true;
    if ((mode === "toggle" || mode === "loop") && playing) {
      onStop?.();
      return;
    }
    onTrigger?.();
  };

  const release = () => {
    pressed = false;
    if (mode === "hold") {
      onStop?.();
    }
  };

  $effect(() => {
    const key = hotkey;
    if (!(grid && key) || inactive) {
      return;
    }
    return untrack(() => grid.register(key, { press, release }));
  });

  setSoundPad({
    get hotkey() {
      return hotkey;
    },
    get playing() {
      return playing;
    },
  });

  const mergedStyle = $derived(
    [accent ? `--pad-accent: ${accent}` : "", style ?? ""]
      .filter(Boolean)
      .join("; ") || undefined
  );
</script>

<button
  bind:this={ref}
  aria-keyshortcuts={hotkey}
  aria-pressed={mode === "toggle" || mode === "loop" ? playing : undefined}
  class={cn(soundPadVariants({ size, variant }), className)}
  data-loading={loading ? "" : undefined}
  data-mode={mode}
  data-playing={playing ? "" : undefined}
  data-pressed={pressed ? "" : undefined}
  data-slot="sound-pad"
  data-sound-pad=""
  disabled={inactive}
  onclick={(event) => {
    onclick?.(event);
    if (!holding && event.detail === 0) {
      press();
      pressed = false;
    }
  }}
  onkeydown={(event) => {
    onkeydown?.(event);
    if (
      holding &&
      (event.key === " " || event.key === "Enter") &&
      !event.repeat
    ) {
      event.preventDefault();
      press();
    }
  }}
  onkeyup={(event) => {
    onkeyup?.(event);
    if (holding && (event.key === " " || event.key === "Enter")) {
      release();
    }
  }}
  onpointerdown={(event) => {
    onpointerdown?.(event);
    if (event.button === 0) {
      press();
    }
  }}
  onpointerleave={(event) => {
    onpointerleave?.(event);
    if (pressed) {
      release();
    }
  }}
  onpointerup={(event) => {
    onpointerup?.(event);
    release();
  }}
  style={mergedStyle}
  type="button"
  {...restProps}
>
  {@render children?.()}
</button>
