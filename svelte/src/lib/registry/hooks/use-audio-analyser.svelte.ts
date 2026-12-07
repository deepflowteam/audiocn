import { untrack } from "svelte";

import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
import { createFrameRelay } from "$lib/registry/lib/audio/frame-source.js";
import type { MeterFrame, VisualFrame } from "$lib/registry/lib/audio/types.js";

import {
  createAnalyserTap,
  createInputNode,
} from "./use-audio-analyser.core.js";
import type {
  AnalyserInput,
  AudioAnalyser,
  AudioAnalyserOptions,
  AudioAnalyserStatus,
} from "./use-audio-analyser.core.js";

export {
  createAnalyserTap,
  createInputNode,
  disconnectFrom,
  getMediaElementSource,
} from "./use-audio-analyser.core.js";
export type {
  AnalyserInput,
  AnalyserTap,
  AnalyserTapOptions,
  AudioAnalyser,
  AudioAnalyserOptions,
  AudioAnalyserStatus,
} from "./use-audio-analyser.core.js";

/**
 * Turns a `MediaStream`, media element or `AudioNode` into meter and visual
 * frame sources. The sources stay the same when the input changes. Pass the
 * input and options as getters: `useAudioAnalyser(() => stream, () => ({ bands }))`.
 */
export const useAudioAnalyser = (
  input: () => AnalyserInput,
  options: () => AudioAnalyserOptions = () => ({})
): AudioAnalyser => {
  const audio = useAudioContext();
  const relays = {
    meter: createFrameRelay<MeterFrame>(),
    visual: createFrameRelay<VisualFrame>(),
  };

  const current = $derived(input());
  const enabled = $derived(options().enabled ?? true);
  const fftSize = $derived(options().fftSize);
  const smoothing = $derived(options().smoothing);
  const bands = $derived(options().bands);
  const minHz = $derived(options().minHz);
  const maxHz = $derived(options().maxHz);
  const historySize = $derived(options().historySize);
  const historyIntervalMs = $derived(options().historyIntervalMs);
  const intervalMs = $derived(options().intervalMs);
  const channels = $derived(options().channels);

  $effect(() => {
    const { context } = audio;
    const source = current;
    const tapOptions = {
      bands,
      channels,
      fftSize,
      historyIntervalMs,
      historySize,
      intervalMs,
      maxHz,
      minHz,
      smoothing,
    };
    const on = enabled;
    return untrack(() => {
      if (!(context && source && on)) {
        return;
      }
      const { node, owned } = createInputNode(context, source);
      const tap = createAnalyserTap(context, node, tapOptions);
      relays.meter.setSource(tap.meter);
      relays.visual.setSource(tap.visual);

      return () => {
        relays.meter.setSource(null);
        relays.visual.setSource(null);
        tap.dispose();
        if (owned) {
          node.disconnect();
        }
      };
    });
  });

  const status = $derived.by((): AudioAnalyserStatus => {
    if (current === null || !enabled) {
      return "idle";
    }
    return audio.status === "running" ? "running" : "suspended";
  });

  return {
    meter: relays.meter,
    get status() {
      return status;
    },
    visual: relays.visual,
  };
};
