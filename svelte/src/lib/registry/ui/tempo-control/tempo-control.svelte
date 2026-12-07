<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import type { TempoChangeDetails } from "$lib/registry/hooks/use-tap-tempo.svelte.js";
  import type { WithElementRef } from "$lib/utils.js";

  export interface TempoControlProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number, details: TempoChangeDetails) => void;
    onValueCommitted?: (value: number) => void;
    /** BPM bounds. Defaults 30 and 600. Both must be positive. */
    min?: number;
    max?: number;
    /** Shift+arrow increment. Default 10. Must be a positive integer. */
    largeStep?: number;
    /** Idle milliseconds before the next tap starts a new sequence. Default 2000. */
    tapTimeout?: number;
    size?: AudioSize;
    disabled?: boolean;
    readOnly?: boolean;
    /** Name of the numeric form field. */
    name?: string;
  }
</script>

<script lang="ts">
  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { useTapTempo } from "$lib/registry/hooks/use-tap-tempo.svelte.js";
  import { clamp } from "$lib/registry/lib/audio/decibels.js";
  import { cn } from "$lib/utils.js";

  import { setTempoControl, tempoControlVariants } from "./context.js";
  import { createNumberField } from "./number-field.svelte.js";
  import TempoControlInput from "./tempo-control-input.svelte";
  import TempoControlTap from "./tempo-control-tap.svelte";

  const TEMPO_FORMAT: Intl.NumberFormatOptions = {
    maximumFractionDigits: 0,
    useGrouping: false,
  };

  let {
    value: valueProp,
    defaultValue = 120,
    onValueChange,
    onValueCommitted,
    min: minProp = 30,
    max: maxProp = 600,
    largeStep = 10,
    tapTimeout = 2000,
    size: sizeProp,
    disabled: disabledProp,
    readOnly = false,
    name,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: TempoControlProps = $props();

  const min = $derived(Math.ceil(minProp));
  const max = $derived(Math.floor(maxProp));
  const config = useAudioConfig();
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  const size = $derived(sizeProp ?? config.size ?? "default");

  // The field is empty while the user has cleared it, whatever the tempo is.
  let empty = $state(false);

  const tempo = useTapTempo(() => ({
    defaultValue,
    disabled,
    max,
    min,
    onValueChange,
    onValueCommitted: (next) => {
      empty = false;
      onValueCommitted?.(next);
    },
    readOnly,
    tapTimeout,
    value: valueProp,
  }));

  const field = createNumberField(() => ({
    disabled,
    format: TEMPO_FORMAT,
    largeStep: Math.max(1, Math.round(largeStep)),
    max,
    min,
    onValueChange: (next, details) => {
      tempo.resetTaps();
      empty = next === null;

      if (next !== null) {
        tempo.setValue(next, {
          event: details.event,
          reason: details.reason === "keyboard" ? "keyboard" : "input",
        });
      }
    },
    onValueCommitted: (next) => {
      if (next === null) {
        empty = false;

        return;
      }

      onValueCommitted?.(clamp(Math.round(next), min, max));
    },
    readOnly,
    smallStep: 1,
    step: 1,
    value: empty ? null : tempo.value,
  }));

  setTempoControl({
    get disabled() {
      return disabled;
    },
    field,
    get readOnly() {
      return readOnly;
    },
    resetTaps: tempo.resetTaps,
    tap: tempo.tap,
  });
</script>

<div
  bind:this={ref}
  aria-label="Tempo"
  class={cn(tempoControlVariants({ size }), className)}
  data-size={size}
  data-slot="tempo-control"
  role="group"
  {...field.stateAttributes}
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <TempoControlInput />
    <TempoControlTap />
  {/if}
</div>
<!-- Carries the BPM in a form, like Base UI's NumberField. -->
<input {...field.hiddenInputAttributes} {name} />
