<script lang="ts">
  import type { TempoControlProps } from "../tempo-control.svelte";
  import TempoControl from "../tempo-control.svelte";
  import type { TempoControlInputProps } from "../tempo-control-input.svelte";
  import TempoControlInput from "../tempo-control-input.svelte";
  import type { TempoControlTapProps } from "../tempo-control-tap.svelte";
  import TempoControlTap from "../tempo-control-tap.svelte";

  let {
    label,
    root = {},
    input = {},
    tap = {},
    tapLabel,
    onInputRef,
  }: {
    /** A visible `<label for>` before the control. */
    label?: { for: string; text: string };
    root?: TempoControlProps;
    input?: TempoControlInputProps;
    /** `null` leaves the tap button out. */
    tap?: TempoControlTapProps | null;
    tapLabel?: string;
    onInputRef?: (element: HTMLInputElement | null) => void;
  } = $props();

  let inputElement = $state<HTMLInputElement | null>(null);

  $effect(() => {
    onInputRef?.(inputElement);
  });
</script>

{#if label}
  <label for={label.for}>{label.text}</label>
{/if}
<TempoControl {...root}>
  <TempoControlInput bind:ref={inputElement} {...input} />
  {#if tap}
    <TempoControlTap {...tap}>
      {#if tapLabel}{tapLabel}{:else}Tap{/if}
    </TempoControlTap>
  {/if}
</TempoControl>
