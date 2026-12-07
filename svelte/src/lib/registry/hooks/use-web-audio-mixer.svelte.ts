import { untrack } from "svelte";
import { createSubscriber } from "svelte/reactivity";

import type {
  AnalyserInput,
  AnalyserTapOptions,
} from "$lib/registry/hooks/use-audio-analyser.core.js";
import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
import type { Mixer } from "$lib/registry/hooks/use-mixer.core.js";
import type {
  FrameSource,
  MeterFrame,
  VisualFrame,
} from "$lib/registry/lib/audio/types.js";

import { createMixerGraph, idOf } from "./use-web-audio-mixer.core.js";
import type {
  DuckingOptions,
  WebAudioMixerGraph,
  WebAudioMixerOptions,
} from "./use-web-audio-mixer.core.js";

export type {
  DuckingOptions,
  WebAudioMixerGraph,
  WebAudioMixerOptions,
} from "./use-web-audio-mixer.core.js";

/**
 * Builds a Web Audio graph from mixer state: a gain, ducking stage and panner
 * per channel, a master bus with an optional limiter, per-channel monitor
 * sends to the speakers, and post-fader meters everywhere. Pass the mixer and
 * the options as getters: `useWebAudioMixer(() => mixer, () => ({ inputs }))`.
 */
export const useWebAudioMixer = (
  mixer: () => Mixer,
  options: () => WebAudioMixerOptions
): WebAudioMixerGraph => {
  const audio = useAudioContext();
  const graph = createMixerGraph();
  const subscribe = createSubscriber((update) => graph.subscribe(update));
  const snapshot = () => {
    subscribe();
    return graph.getSnapshot();
  };

  const analyserKey = $derived(JSON.stringify(options().analyser ?? {}));
  const duckingKey = $derived(JSON.stringify(options().ducking ?? []));
  const limiter = $derived(options().limiter ?? true);
  const enabled = $derived(options().enabled ?? true);
  const channelIds = $derived(mixer().channels.map((channel) => channel.id));
  const idsKey = $derived(channelIds.join("|"));
  const inputsKey = $derived.by(() => {
    const { inputs } = options();
    return channelIds
      .map((id) => {
        const input = inputs[id];
        return `${id}:${input ? idOf(input) : 0}`;
      })
      .join("|");
  });

  $effect(() => {
    const { context } = audio;
    const analyser = analyserKey;
    const withLimiter = limiter;
    const on = enabled;
    return untrack(() => {
      if (!(context && on)) {
        return;
      }
      graph.start(context, {
        analyser: JSON.parse(analyser) as AnalyserTapOptions,
        limiter: withLimiter,
      });
      return () => {
        graph.stop();
      };
    });
  });

  // Inputs are matched by identity through inputsKey; the nodes themselves
  // are read when the graph reconciles.
  $effect(() => {
    const key = inputsKey;
    untrack(() => {
      const latest = options().inputs;
      const wanted: Record<string, AnalyserInput | undefined> = {};
      for (const entry of key.split("|")) {
        const [id] = entry.split(":");
        if (id) {
          wanted[id] = latest[id];
        }
      }
      graph.reconcile(wanted);
    });
  });

  $effect(() => {
    const { state } = mixer();
    untrack(() => {
      graph.apply(state);
    });
  });

  $effect(() => {
    const key = duckingKey;
    return untrack(() => {
      const parsed = JSON.parse(key) as DuckingOptions | DuckingOptions[];
      return graph.duck(Array.isArray(parsed) ? parsed : [parsed]);
    });
  });

  const sources = $derived.by(() => {
    const meters: Record<string, FrameSource<MeterFrame>> = {};
    const visuals: Record<string, FrameSource<VisualFrame>> = {};
    for (const id of idsKey === "" ? [] : idsKey.split("|")) {
      const relays = graph.relaysFor(id);
      meters[id] = relays.meter;
      visuals[id] = relays.visual;
    }
    return { meters, visuals };
  });

  return {
    get context() {
      return snapshot().context;
    },
    get destination() {
      return snapshot().destination;
    },
    master: graph.master,
    get meters() {
      return sources.meters;
    },
    get output() {
      return snapshot().output;
    },
    get visuals() {
      return sources.visuals;
    },
  };
};
