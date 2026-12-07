// Synced from hooks/use-audio-player.ts by svelte/scripts/sync-core.ts. Edit the original.
import type { FrameSource } from "$lib/registry/lib/audio/types.js";

export type AudioPlayerStatus =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "ended"
  | "error";

export interface UseAudioPlayerOptions {
  src?: string;
  autoPlay?: boolean;
  loop?: boolean;
  /** 0..1. Default 1. */
  volume?: number;
  muted?: boolean;
  playbackRate?: number;
  preload?: "none" | "metadata" | "auto";
  /** Needed to analyse audio from another origin. */
  crossOrigin?: "anonymous" | "use-credentials";
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onError?: (error: MediaError | null) => void;
}

export interface AudioPlayerController {
  /** The media element. Pass it to `useAudioAnalyser` or `useWebAudioMixer`. */
  element: HTMLAudioElement | null;
  status: AudioPlayerStatus;
  playing: boolean;
  /** Updates about four times a second. Use `time` for a smooth playhead. */
  currentTime: number;
  duration: number;
  /** End of the buffered range, in seconds. */
  buffered: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  loop: boolean;
  error: MediaError | null;
  play: () => Promise<void>;
  pause: () => void;
  toggle: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  setMuted: (muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  setLoop: (loop: boolean) => void;
  /** The current time on every animation frame while playing. */
  time: FrameSource<number>;
}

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

const bufferedEnd = (element: HTMLAudioElement) => {
  const { buffered } = element;
  return buffered.length > 0 ? buffered.end(buffered.length - 1) : 0;
};

const safeDuration = (element: HTMLAudioElement) =>
  Number.isFinite(element.duration) ? element.duration : 0;

/** One audio element per player, created on the client on first read. */
const createElementStore = () => {
  let element: HTMLAudioElement | null = null;
  return {
    get: () => {
      if (!element && typeof Audio !== "undefined") {
        element = new Audio();
      }
      return element;
    },
    subscribe: () => () => {
      // The element never changes.
    },
  };
};

const getServerElement = () => null;

type Callbacks = Pick<
  UseAudioPlayerOptions,
  "onEnded" | "onError" | "onPause" | "onPlay"
>;

// Exposed to the Svelte hook by svelte/scripts/sync-core.ts.
export { bufferedEnd, createElementStore, safeDuration };
