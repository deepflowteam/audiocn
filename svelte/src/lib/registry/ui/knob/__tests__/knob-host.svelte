<script lang="ts">
  import { untrack } from "svelte";

  import { setAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";

  import type { KnobCapVariant } from "../context.js";
  import KnobCap from "../knob-cap.svelte";
  import KnobDial from "../knob-dial.svelte";
  import KnobLabel from "../knob-label.svelte";
  import KnobScale from "../knob-scale.svelte";
  import type { KnobScaleProps } from "../knob-scale.svelte";
  import KnobValue from "../knob-value.svelte";
  import Knob from "../knob.svelte";
  import type { KnobProps } from "../knob.svelte";

  interface Props {
    knob?: KnobProps;
    /** Children for the knob. Without it, the knob draws its default dial. */
    dial?: boolean;
    dialStyle?: string;
    scale?: KnobScaleProps;
    cap?: KnobCapVariant;
    value?: boolean;
    label?: string;
    /** An AudioContextProvider around the knob. */
    provided?: AudioContext;
  }

  let {
    knob = {},
    dial = false,
    dialStyle,
    scale,
    cap,
    value = false,
    label,
    provided,
  }: Props = $props();

  if (untrack(() => provided)) {
    setAudioContext(() => provided ?? null);
  }
</script>

{#if dial}
  <Knob {...knob}>
    <KnobDial style={dialStyle}>
      {#if scale}
        <KnobScale {...scale} />
      {/if}
      {#if cap}
        <KnobCap variant={cap} />
      {/if}
    </KnobDial>
    {#if value}
      <KnobValue />
    {/if}
    {#if label}
      <KnobLabel>{label}</KnobLabel>
    {/if}
  </Knob>
{:else}
  <Knob {...knob} />
{/if}
