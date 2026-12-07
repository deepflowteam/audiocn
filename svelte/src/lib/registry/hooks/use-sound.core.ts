// Synced from hooks/use-sound.ts by svelte/scripts/sync-core.ts. Edit the original.
import type { FrameSource } from "$lib/registry/lib/audio/types.js";

const RAMP_SECONDS = 0.005;

export interface UseSoundOptions {
  /** 0..1 gain. Default 1. */
  volume?: number;
  /** Default 1. */
  playbackRate?: number;
  loop?: boolean;
  /** Restart instead of layering when played again. Default true. */
  interrupt?: boolean;
  /** Most simultaneous voices when not interrupting. Default 4. */
  maxVoices?: number;
  /**
   * Where the sound goes. Default: the speakers. Pass `null` to route
   * `output` yourself, for example into a mixer.
   */
  destination?: AudioNode | null;
}

export interface SoundController {
  play: () => void;
  stop: () => void;
  isPlaying: boolean;
  isLoaded: boolean;
  error: Error | null;
  duration: number;
  /** Playback progress, 0..1, on every animation frame while playing. */
  progress: FrameSource<number>;
  /** The sound's output node. */
  output: AudioNode | null;
}

const bufferCache = new WeakMap<
  BaseAudioContext,
  Map<string, Promise<AudioBuffer>>
>();

const fetchAndDecode = async (context: BaseAudioContext, src: string) => {
  const response = await fetch(src);
  if (!response.ok) {
    throw new Error(`Could not load ${src}: ${response.status}`);
  }
  const data = await response.arrayBuffer();
  return context.decodeAudioData(data);
};

/** Fetches and decodes a sound once per context. */
export const loadAudioBuffer = (
  context: BaseAudioContext,
  src: string
): Promise<AudioBuffer> => {
  let cache = bufferCache.get(context);
  if (!cache) {
    cache = new Map();
    bufferCache.set(context, cache);
  }
  const cached = cache.get(src);
  if (cached) {
    return cached;
  }
  const loading = fetchAndDecode(context, src);
  cache.set(src, loading);
  const forgetOnFailure = async () => {
    try {
      await loading;
    } catch {
      cache?.delete(src);
    }
  };
  forgetOnFailure();
  return loading;
};

interface Voice {
  node: AudioBufferSourceNode;
  startedAt: number;
}

interface LoadResult {
  src: string;
  buffer: AudioBuffer | null;
  failure: Error | null;
}

// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.
export { RAMP_SECONDS };
