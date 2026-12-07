import { untrack } from "svelte";

import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";

import { DEFAULT_TIME_CONSTANT, disconnectFrom } from "./use-gain-node.core.js";
import type { UseGainNodeOptions } from "./use-gain-node.core.js";

export type { UseGainNodeOptions } from "./use-gain-node.core.js";

export interface GainNodeHandle {
  /** The node, or null on the server and before the context exists. */
  readonly current: GainNode | null;
}

/**
 * A gain node on the shared AudioContext, wired from `input` to
 * `destination`. Pass the options as a getter so they stay live:
 * `useGainNode(() => ({ input: stream, gain }))`. The node is in `.current`.
 */
export const useGainNode = (
  options: () => UseGainNodeOptions = () => ({})
): GainNodeHandle => {
  const audio = useAudioContext();
  // One node per context, however often the derived below re-runs.
  const nodes = new WeakMap<AudioContext, GainNode>();
  const context = $derived(audio.context);
  const node = $derived.by(() => {
    if (!context) {
      return null;
    }
    let created = nodes.get(context);
    if (!created) {
      created = context.createGain();
      nodes.set(context, created);
    }
    return created;
  });
  const input = $derived(options().input);
  const gain = $derived(options().gain ?? 1);
  const destination = $derived(options().destination);
  const timeConstant = $derived(
    options().timeConstant ?? DEFAULT_TIME_CONSTANT
  );
  // Nodes that have had their first gain, which is set, not ramped, so a
  // muted node is never heard at unity while it starts.
  const started = new WeakSet<GainNode>();

  $effect(() => {
    const current = node;
    const value = gain;
    const constant = timeConstant;
    const ctx = context;
    untrack(() => {
      if (!(ctx && current)) {
        return;
      }
      if (started.has(current)) {
        current.gain.setTargetAtTime(value, ctx.currentTime, constant);
      } else {
        started.add(current);
        current.gain.setValueAtTime(value, ctx.currentTime);
      }
    });
  });

  $effect(() => {
    const current = node;
    const source = input;
    const ctx = context;
    return untrack(() => {
      if (!(ctx && current && source)) {
        return;
      }
      const owned = source instanceof MediaStream;
      const from = owned ? ctx.createMediaStreamSource(source) : source;
      from.connect(current);
      return () => {
        if (owned) {
          from.disconnect();
        } else {
          disconnectFrom(from, current);
        }
      };
    });
  });

  $effect(() => {
    const current = node;
    const wanted = destination;
    const ctx = context;
    return untrack(() => {
      if (!(ctx && current)) {
        return;
      }
      const target = wanted === undefined ? ctx.destination : wanted;
      if (!target) {
        return;
      }
      current.connect(target);
      return () => {
        disconnectFrom(current, target);
      };
    });
  });

  return {
    get current() {
      return node;
    },
  };
};
