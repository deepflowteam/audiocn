import { untrack } from "svelte";

import { clamp } from "$lib/registry/lib/audio/decibels.js";
import { subscribeFrame } from "$lib/registry/lib/audio/frame-loop.js";
import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";

import {
  bufferedEnd,
  createElementStore,
  safeDuration,
} from "./use-audio-player.core.js";
import type {
  AudioPlayerController,
  AudioPlayerStatus,
  UseAudioPlayerOptions,
} from "./use-audio-player.core.js";

export type {
  AudioPlayerController,
  AudioPlayerStatus,
  UseAudioPlayerOptions,
} from "./use-audio-player.core.js";

interface PlaybackState {
  status: AudioPlayerStatus;
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  failure: MediaError | null;
}

type Callbacks = Pick<
  UseAudioPlayerOptions,
  "onEnded" | "onError" | "onPause" | "onPlay"
>;

/** Mirrors the element's events into Svelte state. */
const usePlaybackState = (
  element: HTMLAudioElement | null,
  callbacks: () => Callbacks,
  initial: Pick<PlaybackState, "muted" | "playbackRate" | "volume">
): { readonly current: PlaybackState } => {
  let state = $state.raw<PlaybackState>({
    buffered: 0,
    currentTime: 0,
    duration: 0,
    failure: null,
    status: "idle",
    ...initial,
  });

  $effect(() => {
    if (!element) {
      return;
    }
    const patch = (next: Partial<PlaybackState>) => {
      state = { ...state, ...next };
    };
    const sync = () => {
      patch({
        buffered: bufferedEnd(element),
        currentTime: element.currentTime,
        duration: safeDuration(element),
      });
    };
    const handlers: Record<string, () => void> = {
      canplay: () => {
        if (state.status === "loading") {
          patch({ status: "ready" });
        }
      },
      durationchange: sync,
      emptied: () => patch({ buffered: 0, currentTime: 0, duration: 0 }),
      ended: () => {
        patch({ status: "ended" });
        callbacks().onEnded?.();
      },
      error: () => {
        patch({ failure: element.error, status: "error" });
        callbacks().onError?.(element.error);
      },
      loadedmetadata: sync,
      loadstart: () => patch({ failure: null, status: "loading" }),
      pause: () => {
        if (state.status !== "ended") {
          patch({ status: "paused" });
        }
        callbacks().onPause?.();
      },
      playing: () => {
        patch({ status: "playing" });
        callbacks().onPlay?.();
      },
      progress: () => patch({ buffered: bufferedEnd(element) }),
      ratechange: () => patch({ playbackRate: element.playbackRate }),
      seeked: sync,
      timeupdate: () => patch({ currentTime: element.currentTime }),
      volumechange: () =>
        patch({ muted: element.muted, volume: element.volume }),
    };
    const listeners = new AbortController();
    for (const [event, handler] of Object.entries(handlers)) {
      element.addEventListener(event, handler, { signal: listeners.signal });
    }
    return () => {
      listeners.abort();
      // The player pauses on unmount, after this cleanup, so its pause event
      // never reaches us. Record it here.
      if (state.status === "playing") {
        state = { ...state, status: "paused" };
      }
    };
  });

  return {
    get current() {
      return state;
    },
  };
};

const tryPlay = async (audio: HTMLAudioElement) => {
  try {
    await audio.play();
  } catch {
    // Playback was refused, for example before any user gesture.
  }
};

/**
 * Playback state for an audio element the hook owns. Pass the options as a
 * getter so they stay live: `useAudioPlayer(() => ({ src, volume }))`.
 */
export const useAudioPlayer = (
  options: () => UseAudioPlayerOptions = () => ({})
): AudioPlayerController => {
  const store = createElementStore();
  // Created on the client on first read; null on the server.
  const element = store.get();
  const src = $derived(options().src);
  const loop = $derived(options().loop ?? false);
  const volume = $derived(options().volume ?? 1);
  const muted = $derived(options().muted ?? false);
  const playbackRate = $derived(options().playbackRate ?? 1);
  const preload = $derived(options().preload ?? "metadata");
  const crossOrigin = $derived(options().crossOrigin);

  const playback = usePlaybackState(
    element,
    () => {
      const { onEnded, onError, onPause, onPlay } = options();
      return { onEnded, onError, onPause, onPlay };
    },
    untrack(() => ({ muted, playbackRate, volume }))
  );
  let loopOverride = $state<boolean | null>(null);
  const time = createFrameEmitter<number>();
  // Option values last written to the element, so setVolume and friends
  // stick until the option itself changes.
  const applied: { muted?: boolean; playbackRate?: number; volume?: number } =
    {};

  $effect(() => {
    const audio = store.get();
    return () => {
      audio?.pause();
    };
  });

  $effect(() => {
    const value = preload;
    untrack(() => {
      const audio = store.get();
      if (audio) {
        audio.preload = value;
      }
    });
  });

  $effect(() => {
    const source = src;
    const nextCrossOrigin = crossOrigin ?? null;
    untrack(() => {
      const audio = store.get();
      if (!audio) {
        return;
      }
      const crossOriginChanged = audio.crossOrigin !== nextCrossOrigin;
      audio.crossOrigin = nextCrossOrigin;
      if (!source) {
        if (audio.hasAttribute("src")) {
          // Removing the attribute alone keeps the old track playing.
          audio.removeAttribute("src");
          audio.load();
        }
        return;
      }
      if (crossOriginChanged || audio.getAttribute("src") !== source) {
        audio.src = source;
        audio.load();
      }
      // A re-run with the same source only resumes a track that never started.
      if (options().autoPlay && audio.paused && audio.currentTime === 0) {
        tryPlay(audio);
      }
    });
  });

  $effect(() => {
    const value = volume;
    untrack(() => {
      const audio = store.get();
      if (audio && applied.volume !== value) {
        applied.volume = value;
        audio.volume = clamp(value, 0, 1);
      }
    });
  });

  $effect(() => {
    const value = muted;
    untrack(() => {
      const audio = store.get();
      if (audio && applied.muted !== value) {
        applied.muted = value;
        audio.muted = value;
      }
    });
  });

  $effect(() => {
    const value = playbackRate;
    untrack(() => {
      const audio = store.get();
      if (audio && applied.playbackRate !== value) {
        applied.playbackRate = value;
        audio.playbackRate = value;
      }
    });
  });

  const effectiveLoop = $derived(loopOverride ?? loop);

  $effect(() => {
    const value = effectiveLoop;
    untrack(() => {
      const audio = store.get();
      if (audio) {
        audio.loop = value;
      }
    });
  });

  const status = $derived<AudioPlayerStatus>(
    src ? playback.current.status : "idle"
  );
  const playing = $derived(status === "playing");

  $effect(() => {
    const isPlaying = playing;
    return untrack(() => {
      const audio = store.get();
      if (!(audio && isPlaying)) {
        return;
      }
      return subscribeFrame(() => {
        time.emit(audio.currentTime);
      });
    });
  });

  const play = async () => {
    const audio = store.get();
    if (!audio) {
      return;
    }
    if (audio.ended) {
      audio.currentTime = 0;
    }
    await tryPlay(audio);
  };

  const pause = () => {
    store.get()?.pause();
  };

  return {
    get buffered() {
      return playback.current.buffered;
    },
    get currentTime() {
      return src ? playback.current.currentTime : 0;
    },
    get duration() {
      return playback.current.duration;
    },
    element,
    get error() {
      return playback.current.failure;
    },
    get loop() {
      return effectiveLoop;
    },
    get muted() {
      return playback.current.muted;
    },
    pause,
    play,
    get playbackRate() {
      return playback.current.playbackRate;
    },
    get playing() {
      return playing;
    },
    seek: (seconds) => {
      const audio = store.get();
      if (!audio) {
        return;
      }
      const target = clamp(seconds, 0, safeDuration(audio) || seconds);
      audio.currentTime = target;
      time.emit(target);
    },
    setLoop: (next) => {
      loopOverride = next;
    },
    setMuted: (next) => {
      const audio = store.get();
      if (audio) {
        audio.muted = next;
      }
    },
    setPlaybackRate: (next) => {
      const audio = store.get();
      if (audio) {
        audio.playbackRate = next;
      }
    },
    setVolume: (next) => {
      const audio = store.get();
      if (audio) {
        audio.volume = clamp(next, 0, 1);
      }
    },
    get status() {
      return status;
    },
    time,
    toggle: async () => {
      if (store.get()?.paused) {
        await play();
      } else {
        pause();
      }
    },
    get volume() {
      return playback.current.volume;
    },
  };
};
