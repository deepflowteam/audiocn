<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface SoundPadGridProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    /**
     * The most columns. The grid drops columns to keep pads at least
     * `--pad-min-width` wide (default 5.5rem). Default 4.
     */
    columns?: number;
    /** Listen for pad hotkeys. Default false. */
    hotkeys?: boolean;
    /** `global` listens on the whole page, never while typing. Default `focus`. */
    hotkeyScope?: "focus" | "global";
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { cn } from "$lib/utils.js";

  import { isTyping, moveFocus, setSoundPadGrid } from "./context.js";
  import type { PadHandlers } from "./context.js";

  let {
    columns = 4,
    hotkeys = false,
    hotkeyScope = "focus",
    ref = $bindable(null),
    class: className,
    style,
    children,
    onkeydown,
    onkeyup,
    ...restProps
  }: SoundPadGridProps = $props();

  const pads = new Map<string, PadHandlers>();
  const held = new Set<string>();

  const register = (hotkey: string, handlers: PadHandlers) => {
    const key = hotkey.toLowerCase();
    pads.set(key, handlers);
    return () => {
      if (pads.get(key) === handlers) {
        pads.delete(key);
        // A pad going away (disabled, loading, unmounted) mid-hold won't see
        // its keyup, so release it now.
        if (held.delete(key)) {
          handlers.release();
        }
      }
    };
  };

  const handleDown = (
    key: string,
    repeat: boolean,
    target: EventTarget | null
  ) => {
    if (!hotkeys || repeat || isTyping(target)) {
      return false;
    }
    const pad = pads.get(key.toLowerCase());
    if (!pad) {
      return false;
    }
    held.add(key.toLowerCase());
    pad.press();
    return true;
  };

  const handleUp = (key: string) => {
    const normalized = key.toLowerCase();
    if (!held.has(normalized)) {
      return;
    }
    held.delete(normalized);
    pads.get(normalized)?.release();
  };

  $effect(() => {
    if (!hotkeys || hotkeyScope !== "global") {
      return;
    }
    return untrack(() => {
      const down = (event: KeyboardEvent) => {
        if (event.metaKey || event.ctrlKey || event.altKey) {
          return;
        }
        if (handleDown(event.key, event.repeat, event.target)) {
          event.preventDefault();
        }
      };
      const up = (event: KeyboardEvent) => {
        handleUp(event.key);
      };
      // Keyups never arrive once the window loses focus or this subscription
      // ends, so release what is held then.
      const releaseHeld = () => {
        for (const key of held) {
          pads.get(key)?.release();
        }
        held.clear();
      };
      document.addEventListener("keydown", down);
      document.addEventListener("keyup", up);
      window.addEventListener("blur", releaseHeld);
      return () => {
        document.removeEventListener("keydown", down);
        document.removeEventListener("keyup", up);
        window.removeEventListener("blur", releaseHeld);
        releaseHeld();
      };
    });
  });

  setSoundPadGrid({
    get hotkeys() {
      return hotkeys;
    },
    register,
  });

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }
  ) => {
    onkeydown?.(event);
    if (event.defaultPrevented) {
      return;
    }
    const hotkeyPressed =
      hotkeyScope === "focus" &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      handleDown(event.key, event.repeat, event.target);
    if (hotkeyPressed) {
      event.preventDefault();
      return;
    }
    moveFocus(event);
  };

  const handleKeyUp = (
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }
  ) => {
    onkeyup?.(event);
    if (hotkeyScope === "focus") {
      handleUp(event.key);
    }
  };

  // Up to `columns` tracks, never narrower than --pad-min-width.
  const padColumns = $derived(
    `repeat(auto-fill, minmax(max(var(--pad-min-width, 5.5rem), calc((100% - ${columns - 1} * var(--pad-gap)) / ${columns})), 1fr))`
  );
</script>

<div
  bind:this={ref}
  class={cn(
    "grid grid-cols-(--pad-columns) gap-(--pad-gap) [--pad-gap:0.5rem]",
    className
  )}
  data-slot="sound-pad-grid"
  onkeydown={handleKeyDown}
  onkeyup={handleKeyUp}
  role="group"
  style="--pad-columns: {padColumns}; {style ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>
