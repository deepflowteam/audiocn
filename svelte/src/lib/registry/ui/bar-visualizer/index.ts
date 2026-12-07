import Root from "./bar-visualizer.svelte";

export type { BarVisualizerProps } from "./bar-visualizer.svelte";

/** What `bind:this` on a BarVisualizer exposes; React's `actionsRef`. */
export interface BarVisualizerActions {
  /** Paint levels (0..1) directly. They are resampled to the bar count. */
  paint: (levels: ArrayLike<number>) => void;
}

export { Root, Root as BarVisualizer };
