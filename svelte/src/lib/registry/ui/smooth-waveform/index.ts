import type { VisualFrame } from "$lib/registry/lib/audio/types.js";

import Root from "./smooth-waveform.svelte";

export type { SmoothWaveformMode } from "./painter.js";
export type { SmoothWaveformProps } from "./smooth-waveform.svelte";

/** What `bind:this` on a SmoothWaveform exposes; React's `actionsRef`. */
export interface SmoothWaveformActions {
  /** Paint a frame directly. */
  paint: (frame: VisualFrame) => void;
  /** Forget the last frame, so the line falls flat. */
  clear: () => void;
}

export { Root, Root as SmoothWaveform };
