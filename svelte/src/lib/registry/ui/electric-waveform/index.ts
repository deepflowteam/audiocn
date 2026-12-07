import type { VisualFrame } from "$lib/registry/lib/audio/types.js";

import Root from "./electric-waveform.svelte";

export { createElectricTrace } from "./painter.js";
export type {
  ElectricBranch,
  ElectricTrace,
  ElectricTraceGeometry,
  ElectricTraceOptions,
  ElectricWaveformMode,
} from "./painter.js";
export type { ElectricWaveformProps } from "./electric-waveform.svelte";

/** What `bind:this` on an ElectricWaveform exposes; React's `actionsRef`. */
export interface ElectricWaveformActions {
  /** Paint a frame directly. */
  paint: (frame: VisualFrame) => void;
  /** Forget the last frame, so the line falls flat. */
  clear: () => void;
}

export { Root, Root as ElectricWaveform };
