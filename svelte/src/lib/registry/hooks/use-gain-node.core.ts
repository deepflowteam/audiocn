// Synced from hooks/use-gain-node.ts by svelte/scripts/sync-core.ts. Edit the original.
const DEFAULT_TIME_CONSTANT = 0.01;

export interface UseGainNodeOptions {
  /**
   * What feeds the node: a `MediaStream` (wrapped in a source node for you)
   * or any `AudioNode`.
   */
  input?: MediaStream | AudioNode | null;
  /** Linear gain, ramped so changes never click. Default 1. */
  gain?: number;
  /**
   * Where the node plays. Leave it out for the speakers, pass `null` to
   * route it yourself, or pass a node such as a mixer input.
   */
  destination?: AudioNode | null;
  /** Ramp time constant, in seconds. Default 0.01. */
  timeConstant?: number;
}

const disconnectFrom = (node: AudioNode, target: AudioNode) => {
  try {
    node.disconnect(target);
  } catch {
    // Already disconnected, for example by the node's owner.
  }
};

// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.
export { DEFAULT_TIME_CONSTANT, disconnectFrom };
