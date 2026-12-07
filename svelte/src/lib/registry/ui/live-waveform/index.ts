import type { VisualFrame } from "$lib/registry/lib/audio/types.js";

import Root from "./live-waveform.svelte";

export type { LiveWaveformProps } from "./live-waveform.svelte";

/** What `bind:this` on a LiveWaveform exposes; React's `actionsRef`. */
export interface LiveWaveformActions {
  /** Paint a frame directly. */
  paint: (frame: VisualFrame) => void;
  /** Clear the canvas and forget the last frame. */
  clear: () => void;
}

export { Root, Root as LiveWaveform };
