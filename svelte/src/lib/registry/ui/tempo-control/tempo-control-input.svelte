<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type TempoControlInputProps = WithElementRef<
    Omit<HTMLInputAttributes, "value" | "type">,
    HTMLInputElement
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useTempoControl } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    oninput,
    onkeydown,
    onblur,
    ...restProps
  }: TempoControlInputProps = $props();

  const tempo = useTempoControl();
  const { field } = tempo;

  $effect(() => {
    field.setInputElement(ref);
    return () => field.setInputElement(null);
  });
</script>

<div
  class="flex h-(--tempo-height) items-center rounded-lg bg-input/50 focus-within:ring-3 focus-within:ring-ring/30"
  data-slot="tempo-control-input-group"
  role="group"
  {...field.stateAttributes}
>
  <input
    bind:this={ref}
    aria-label="Tempo in beats per minute"
    class={cn(
      "h-full w-11 bg-transparent px-2 text-end font-mono text-sm tabular-nums outline-hidden",
      className
    )}
    data-slot="tempo-control-input"
    {...field.inputAttributes}
    {...field.stateAttributes}
    {...restProps}
    value={field.text}
    oninput={(event) => {
      oninput?.(event);
      if (event.defaultPrevented) {
        return;
      }
      if (!(tempo.disabled || tempo.readOnly)) {
        tempo.resetTaps();
      }
      field.handleInput(event);
    }}
    onkeydown={(event) => {
      onkeydown?.(event);
      field.handleKeyDown(event);
    }}
    onblur={(event) => {
      onblur?.(event);
      field.handleBlur(event);
    }}
  />
  <span
    aria-hidden="true"
    class="pr-2 text-xs text-muted-foreground"
    data-slot="tempo-control-unit"
  >
    BPM
  </span>
</div>
