<script lang="ts">
  import { untrack } from "svelte";
  import type { ClassValue } from "svelte/elements";

  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { cn } from "$lib/utils.js";

  import { useKnob, useKnobDial } from "./context.js";

  /** The inline editor KnobValue shows while a value is typed. */
  let {
    class: className,
    style,
  }: { class?: ClassValue | null; style?: string | null } = $props();

  const knob = useKnob("KnobValue");
  const dial = useKnobDial();
  let draft = $state(untrack(() => knob.format(knob.value)));
  let done = false;

  const focusInput = (node: HTMLInputElement) => {
    node.focus();
    node.select();
  };

  const focusDial = (from: HTMLElement) => {
    from
      .closest("[data-slot='knob']")
      ?.querySelector<HTMLElement>("[data-slot='knob-dial']")
      ?.focus();
  };

  const finish = (apply: boolean) => {
    if (done) {
      return;
    }
    done = true;
    knob.setEditing(false);
    const parsed = apply ? knob.parse(draft) : null;
    if (parsed === null || Number.isNaN(parsed)) {
      return;
    }
    const next = dial.quantize(
      clamp(parsed, dial.min, dial.max),
      Math.min(dial.fineStep, dial.step)
    );
    dial.change(next, { reason: "input" });
    dial.commit(next);
  };
</script>

<input
  {@attach focusInput}
  bind:value={draft}
  aria-label="Value"
  class={cn(
    "h-4 w-(--knob-value-width) min-w-0 rounded-sm bg-background p-0 text-center font-mono text-xs tabular-nums ring-1 ring-ring/50 outline-none focus-visible:ring-2 focus-visible:ring-foreground",
    className
  )}
  data-slot="knob-value-input"
  onblur={() => finish(true)}
  onkeydown={(event) => {
    if (event.key !== "Enter" && event.key !== "Escape") {
      return;
    }
    event.preventDefault();
    const input = event.currentTarget;
    finish(event.key === "Enter");
    focusDial(input);
  }}
  {style}
/>
