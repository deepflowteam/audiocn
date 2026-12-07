import Canvas from "./spectrum-canvas.svelte";
import FrequencyAxis from "./spectrum-frequency-axis.svelte";
import LevelAxis from "./spectrum-level-axis.svelte";
import Root from "./spectrum.svelte";

export type { SpectrumProps } from "./spectrum.svelte";
export type { SpectrumFrequencyAxisProps } from "./spectrum-frequency-axis.svelte";
export type { SpectrumLevelAxisProps } from "./spectrum-level-axis.svelte";

export {
  Canvas,
  Canvas as SpectrumCanvas,
  FrequencyAxis,
  FrequencyAxis as SpectrumFrequencyAxis,
  LevelAxis,
  LevelAxis as SpectrumLevelAxis,
  Root,
  Root as Spectrum,
};
