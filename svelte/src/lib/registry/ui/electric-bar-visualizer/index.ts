import Root from "./electric-bar-visualizer.svelte";

export { createElectricScene, layoutElectricBars } from "./painter.js";
export type {
  ElectricArc,
  ElectricLayout,
  ElectricLayoutOptions,
  ElectricScene,
  ElectricSceneOptions,
} from "./painter.js";
export type { ElectricBarVisualizerProps } from "./electric-bar-visualizer.svelte";

/** What `bind:this` on an ElectricBarVisualizer exposes; React's `actionsRef`. */
export interface ElectricBarVisualizerActions {
  /** Paint levels (0..1) directly. They are resampled to the bar count. */
  paint: (levels: ArrayLike<number>) => void;
}

export { Root, Root as ElectricBarVisualizer };
