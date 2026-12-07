import { untrack } from "svelte";

import { useAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";
import { loadAudioBuffer } from "$lib/registry/hooks/use-sound.core.js";

import {
  computePeaks,
  IDLE,
  LOADING,
  UNSUPPORTED,
} from "./use-waveform-data.core.js";
import type {
  UseWaveformDataOptions,
  WaveformData,
} from "./use-waveform-data.core.js";

export { computePeaks } from "./use-waveform-data.core.js";
export type {
  UseWaveformDataOptions,
  WaveformData,
  WaveformDataStatus,
} from "./use-waveform-data.core.js";

interface LoadResult {
  key: string;
  data: WaveformData;
}

/**
 * Decodes a file (or takes an `AudioBuffer`) and reduces it to waveform
 * peaks. Pass the source and options as getters:
 * `useWaveformData(() => src, () => ({ samples }))`.
 */
export const useWaveformData = (
  src: () => string | AudioBuffer | null,
  options: () => UseWaveformDataOptions = () => ({})
): WaveformData => {
  const audio = useAudioContext();
  const source = $derived(src());
  const samples = $derived(options().samples ?? 512);
  let result = $state.raw<LoadResult | null>(null);
  const key = $derived(
    typeof source === "string" ? `${samples}:${source}` : ""
  );

  $effect(() => {
    const { context } = audio;
    const url = source;
    const count = samples;
    return untrack(() => {
      if (typeof url !== "string" || !context) {
        return;
      }
      let cancelled = false;
      const load = async () => {
        try {
          const buffer = await loadAudioBuffer(context, url);
          if (!cancelled) {
            result = {
              data: {
                duration: buffer.duration,
                error: null,
                peaks: computePeaks(buffer, count),
                status: "ready",
              },
              key: `${count}:${url}`,
            };
          }
        } catch (error) {
          if (!cancelled) {
            result = {
              data: {
                ...IDLE,
                error:
                  error instanceof Error ? error : new Error(String(error)),
                status: "error",
              },
              key: `${count}:${url}`,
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

  const direct = $derived.by((): WaveformData | null => {
    if (!source || typeof source === "string") {
      return null;
    }
    return {
      duration: source.duration,
      error: null,
      peaks: computePeaks(source, samples),
      status: "ready",
    };
  });

  const data = $derived.by((): WaveformData => {
    if (!source) {
      return IDLE;
    }
    if (direct) {
      return direct;
    }
    // Without Web Audio there is nothing to decode with; say so instead of
    // loading forever.
    if (audio.status === "unsupported") {
      return UNSUPPORTED;
    }
    return result?.key === key ? result.data : LOADING;
  });

  return {
    get duration() {
      return data.duration;
    },
    get error() {
      return data.error;
    },
    get peaks() {
      return data.peaks;
    },
    get status() {
      return data.status;
    },
  };
};
