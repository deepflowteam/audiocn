<script lang="ts">
  import type { ParameterSliderProps } from "../parameter-slider.svelte";
  import ParameterSlider from "../parameter-slider.svelte";
  import ParameterSliderControl from "../parameter-slider-control.svelte";
  import ParameterSliderDescription from "../parameter-slider-description.svelte";
  import ParameterSliderHeader from "../parameter-slider-header.svelte";
  import ParameterSliderInput from "../parameter-slider-input.svelte";
  import ParameterSliderLabel from "../parameter-slider-label.svelte";
  import ParameterSliderMarks from "../parameter-slider-marks.svelte";
  import ParameterSliderReset from "../parameter-slider-reset.svelte";
  import ParameterSliderValue from "../parameter-slider-value.svelte";

  let {
    label,
    full = false,
    ...slider
  }: ParameterSliderProps & {
    label?: string;
    /** Render every part, not only the label and the control. */
    full?: boolean;
  } = $props();
</script>

<ParameterSlider {...slider}>
  {#if full}
    <ParameterSliderHeader>
      <ParameterSliderLabel>{label}</ParameterSliderLabel>
      <ParameterSliderReset />
      <ParameterSliderValue />
      <ParameterSliderInput />
    </ParameterSliderHeader>
  {:else if label}
    <ParameterSliderLabel>{label}</ParameterSliderLabel>
  {/if}
  <ParameterSliderControl />
  {#if full}
    <ParameterSliderMarks />
    <ParameterSliderDescription>About this one.</ParameterSliderDescription>
  {/if}
</ParameterSlider>
