<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface FaderValueProps extends WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  > {
    /** Click to type a value. Default false. */
    editable?: boolean;
  }
</script>

<script lang="ts">
  import { clamp, SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
  import { cn } from "$lib/utils.js";

  import { parseDb, useFader, widestValue } from "./context.js";

  let {
    editable = false,
    ref = $bindable(null),
    class: className,
    style,
    children: _children,
    ...restProps
  }: FaderValueProps = $props();

  const fader = useFader("FaderValue");
  // A fixed width, so moving the fader never shifts the layout around it.
  const widthStyle = $derived(
    `--fader-value-width: ${widestValue(fader.format, fader.min, fader.max)}ch; ${style ?? ""}`
  );
  let editing = $state(false);
  let draft = $state("");

  const focusInput = (node: HTMLInputElement) => {
    node.focus();
    node.select();
  };

  const finish = (apply: boolean) => {
    // Removing the focused input can blur it after Enter or Escape.
    if (!editing) {
      return;
    }
    editing = false;
    if (!apply) {
      return;
    }
    const parsed = parseDb(draft);
    if (parsed === null) {
      return;
    }
    const next =
      parsed === SILENCE_DB ? fader.min : clamp(parsed, fader.min, fader.max);
    fader.change(next, { reason: "input" });
    fader.commit(next);
  };

  const text = $derived(fader.format(fader.value));
</script>

{#if editing}
  <input
    {@attach focusInput}
    bind:value={draft}
    aria-label="Value in dB"
    class={cn(
      "h-6 w-[calc(var(--fader-value-width)+0.75rem)] rounded-md border bg-background px-[calc(0.375rem-1px)] text-end font-mono text-xs tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
      className
    )}
    data-slot="fader-value-input"
    onblur={() => finish(true)}
    onkeydown={(event) => {
      if (event.key === "Enter") {
        finish(true);
      } else if (event.key === "Escape") {
        finish(false);
      }
    }}
    style={widthStyle}
  />
{:else if editable}
  <button
    class={cn(
      "h-6 w-[calc(var(--fader-value-width)+0.75rem)] shrink-0 rounded-md text-end font-mono text-xs text-muted-foreground tabular-nums outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30",
      "px-1.5",
      className
    )}
    data-slot="fader-value"
    disabled={fader.disabled}
    onclick={() => {
      draft = fader.value === SILENCE_DB ? "-inf" : String(fader.value);
      editing = true;
    }}
    style={widthStyle}
    type="button"
  >
    {text}
  </button>
{:else}
  <span
    bind:this={ref}
    class={cn(
      "inline-block w-(--fader-value-width) shrink-0 text-end font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums",
      className
    )}
    data-slot="fader-value"
    style={widthStyle}
    {...restProps}
  >
    {text}
  </span>
{/if}
