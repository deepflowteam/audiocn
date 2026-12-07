import Root from "./clip-indicator.svelte";

export type { ClipIndicatorProps } from "./clip-indicator.svelte";

/** What `bind:this` on a ClipIndicator exposes; React's `actionsRef`. */
export interface ClipIndicatorActions {
  /** Feed a level reading. */
  report: (db: number) => void;
  /** Turn the light off and clear the count. */
  reset: () => void;
}

export { Root, Root as ClipIndicator };
