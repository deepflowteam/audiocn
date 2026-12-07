import { untrack } from "svelte";

import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
import { useGainNode } from "$lib/registry/hooks/use-gain-node.svelte.js";
import { subscribeFrame } from "$lib/registry/lib/audio/frame-loop.js";
import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";

import { loadAudioBuffer, RAMP_SECONDS } from "./use-sound.core.js";
import type { SoundController, UseSoundOptions } from "./use-sound.core.js";

export { loadAudioBuffer } from "./use-sound.core.js";
export type { SoundController, UseSoundOptions } from "./use-sound.core.js";

interface Voice {
  node: AudioBufferSourceNode;
  startedAt: number;
}

interface LoadResult {
  src: string;
  buffer: AudioBuffer | null;
  failure: Error | null;
}

interface SoundBuffer {
  buffer: AudioBuffer | null;
  failure: Error | null;
}

/** Loads a sound by URL, or passes an `AudioBuffer` straight through. */
const useSoundBuffer = (
  context: () => AudioContext | null,
  src: () => string | AudioBuffer | null
): { readonly current: SoundBuffer } => {
  let result = $state.raw<LoadResult | null>(null);

  $effect(() => {
    const ctx = context();
    const url = src();
    return untrack(() => {
      if (!(ctx && typeof url === "string")) {
        return;
      }
      let cancelled = false;
      const load = async () => {
        try {
          const buffer = await loadAudioBuffer(ctx, url);
          if (!cancelled) {
            result = { buffer, failure: null, src: url };
          }
        } catch (error) {
          if (!cancelled) {
            result = {
              buffer: null,
              failure:
                error instanceof Error ? error : new Error(String(error)),
              src: url,
            };
          }
        }
      };
      load();
      return () => {
        cancelled = true;
      };
    });
  });

  const current = $derived.by((): SoundBuffer => {
    const value = src();
    if (!value) {
      return { buffer: null, failure: null };
    }
    if (typeof value !== "string") {
      return { buffer: value, failure: null };
    }
    if (result?.src !== value) {
      return { buffer: null, failure: null };
    }
    return { buffer: result.buffer, failure: result.failure };
  });

  return {
    get current() {
      return current;
    },
  };
};

/**
 * Low-latency playback of a short sound, decoded into memory. Pass the source
 * and options as getters: `useSound(() => src, () => ({ volume }))`.
 */
export const useSound = (
  src: () => string | AudioBuffer | null,
  options: () => UseSoundOptions = () => ({})
): SoundController => {
  const audio = useAudioContext();
  const source = $derived(src());
  const loaded = useSoundBuffer(
    () => audio.context,
    () => source
  );
  let isPlaying = $state(false);
  let voices: Voice[] = [];
  const progress = createFrameEmitter<number>();
  const output = useGainNode(() => {
    const { destination, volume = 1 } = options();
    return { destination, gain: volume, timeConstant: RAMP_SECONDS };
  });

  const stop = () => {
    for (const voice of voices) {
      try {
        voice.node.stop();
      } catch {
        // Already stopped.
      }
    }
    voices = [];
    isPlaying = false;
  };

  const play = () => {
    const { context } = audio;
    const { buffer } = loaded.current;
    const node = output.current;
    if (!(context && buffer && node)) {
      return;
    }
    const {
      playbackRate = 1,
      loop = false,
      interrupt = true,
      maxVoices = 4,
    } = options();
    if (context.state === "suspended") {
      context.resume();
    }
    if (interrupt) {
      stop();
    } else if (voices.length >= maxVoices) {
      voices.shift()?.node.stop();
    }
    const voiceNode = context.createBufferSource();
    voiceNode.buffer = buffer;
    voiceNode.loop = loop;
    voiceNode.playbackRate.value = playbackRate;
    voiceNode.connect(node);
    const voice: Voice = { node: voiceNode, startedAt: context.currentTime };
    voiceNode.addEventListener(
      "ended",
      () => {
        voices = voices.filter((item) => item !== voice);
        if (voices.length === 0) {
          isPlaying = false;
          progress.emit(0);
        }
      },
      { once: true }
    );
    voiceNode.start();
    voices.push(voice);
    isPlaying = true;
  };

  $effect(() => {
    const playing = isPlaying;
    const { context } = audio;
    return untrack(() => {
      if (!(playing && context)) {
        return;
      }
      return subscribeFrame(() => {
        // A voice keeps the loop and rate it started with.
        const latest = voices.at(-1);
        const played = latest?.node.buffer;
        if (!(latest && played)) {
          return;
        }
        const elapsed =
          (context.currentTime - latest.startedAt) *
          latest.node.playbackRate.value;
        const value = latest.node.loop
          ? (elapsed % played.duration) / played.duration
          : Math.min(1, elapsed / played.duration);
        progress.emit(value);
      });
    });
  });

  $effect(() => stop);

  return {
    get duration() {
      return loaded.current.buffer?.duration ?? 0;
    },
    get error() {
      return loaded.current.failure;
    },
    get isLoaded() {
      return loaded.current.buffer !== null;
    },
    get isPlaying() {
      return isPlaying;
    },
    get output() {
      return output.current;
    },
    play,
    progress,
    stop,
  };
};
