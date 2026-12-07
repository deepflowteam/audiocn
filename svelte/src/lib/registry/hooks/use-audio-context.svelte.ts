import { createContext } from "svelte";

export type AudioContextStatus = AudioContextState | "unsupported";

let sharedContext: AudioContext | null = null;

/** The page-wide `AudioContext`, created on first use. Null on the server. */
export const getSharedAudioContext = (): AudioContext | null => {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") {
    return null;
  }
  if (!sharedContext || sharedContext.state === "closed") {
    sharedContext = new AudioContext({ latencyHint: "interactive" });
  }
  return sharedContext;
};

const [getProvided, setProvided] = createContext<() => AudioContext | null>();

/**
 * Makes every audiocn hook below the calling component use `context`. The
 * counterpart of React's `AudioContextProvider`.
 */
export const setAudioContext = (context: () => AudioContext | null): void => {
  setProvided(context);
};

/** The context from `setAudioContext`, or null. Never creates one. */
export const useProvidedAudioContext = (): AudioContext | null => {
  try {
    return getProvided()();
  } catch {
    // No provider above this component.
    return null;
  }
};

const GESTURE_EVENTS = ["pointerdown", "keydown", "touchend"] as const;

export interface UseAudioContextResult {
  readonly context: AudioContext | null;
  readonly status: AudioContextStatus;
  /** Resumes a suspended context. Call it from a user gesture. */
  resume: () => Promise<void>;
}

/**
 * The shared (or provided) `AudioContext`. It resumes automatically on the
 * first click or key press, which browsers require before audio can start.
 */
export const useAudioContext = (): UseAudioContextResult => {
  let provided: (() => AudioContext | null) | null = null;
  try {
    provided = getProvided();
  } catch {
    provided = null;
  }

  const context = $derived(provided?.() ?? getSharedAudioContext());
  let status = $state<AudioContextStatus>("suspended");

  $effect(() => {
    const current = context;
    status = current?.state ?? "unsupported";
    if (!current) {
      return;
    }
    const onChange = () => {
      status = current.state;
    };
    const resumeOnGesture = async () => {
      if (current.state !== "suspended") {
        return;
      }
      try {
        await current.resume();
      } catch {
        // The browser can still refuse; the next gesture tries again.
      }
    };
    current.addEventListener("statechange", onChange);
    for (const event of GESTURE_EVENTS) {
      document.addEventListener(event, resumeOnGesture, { passive: true });
    }
    return () => {
      current.removeEventListener("statechange", onChange);
      for (const event of GESTURE_EVENTS) {
        document.removeEventListener(event, resumeOnGesture);
      }
    };
  });

  return {
    get context() {
      return context;
    },
    resume: async () => {
      if (context && context.state === "suspended") {
        await context.resume();
      }
    },
    get status() {
      return status;
    },
  };
};
