import { untrack } from "svelte";

import {
  createState,
  isChannelAudible,
  mixerReducer,
  readPersisted,
  writePersisted,
} from "./use-mixer.core.js";
import type { Mixer, MixerState, UseMixerOptions } from "./use-mixer.core.js";

export { isChannelAudible, mixerReducer } from "./use-mixer.core.js";
export type {
  Mixer,
  MixerChannelInit,
  MixerChannelState,
  MixerMasterState,
  MixerState,
  UseMixerOptions,
} from "./use-mixer.core.js";

type MixerAction = Parameters<typeof mixerReducer>[1];

/**
 * State for a mixer: gain, mute, solo, pan and monitor per channel, plus a
 * master. Pass the options as a getter so a controlled `state` stays live:
 * `useMixer(() => ({ state, onStateChange }))`. `channels` and `master` are
 * read once, as initial state.
 */
export const useMixer = (
  options: () => UseMixerOptions = () => ({})
): Mixer => {
  const initial = untrack(() => {
    const { channels, master } = options();
    return createState(channels, master);
  });
  let own = $state.raw(initial);
  const controlledState = $derived(options().state);
  const persistKey = $derived(options().persistKey);
  const controlled = $derived(controlledState !== undefined);
  const state = $derived(controlledState ?? own);
  // The latest state, ahead of a render: commits within one tick chain.
  let latest = untrack(() => state);

  $effect.pre(() => {
    latest = state;
  });

  const commit = (next: MixerState) => {
    if (next === latest) {
      return;
    }
    latest = next;
    if (!controlled) {
      own = next;
      // Saved on change, not from an effect: an effect would also write the
      // defaults on mount, over what the restore below is about to load.
      if (persistKey) {
        writePersisted(persistKey, next);
      }
    }
    options().onStateChange?.(next);
  };

  const dispatch = (action: MixerAction) => {
    commit(mixerReducer(latest, action));
  };

  $effect(() => {
    const key = persistKey;
    const isControlled = controlled;
    untrack(() => {
      if (!key || isControlled) {
        return;
      }
      const persisted = readPersisted(key);
      if (persisted) {
        own = persisted;
      }
    });
  });

  return {
    addChannel: (channel) => dispatch({ channel, type: "add" }),
    channel: (id) => state.channels.find((channel) => channel.id === id),
    get channels() {
      return state.channels;
    },
    isAudible: (id) => isChannelAudible(state, id),
    isDimmed: (id) => {
      const anySolo = state.channels.some((channel) => channel.solo);
      const channel = state.channels.find((item) => item.id === id);
      return Boolean(channel && !channel.muted && anySolo && !channel.solo);
    },
    get master() {
      return state.master;
    },
    removeChannel: (id) => dispatch({ id, type: "remove" }),
    reset: () => commit(initial),
    setGain: (id, gainDb) =>
      dispatch({ id, patch: { gainDb }, type: "channel" }),
    setMasterGain: (gainDb) => dispatch({ patch: { gainDb }, type: "master" }),
    setMasterMuted: (muted) => dispatch({ patch: { muted }, type: "master" }),
    setMonitor: (id, monitor) =>
      dispatch({ id, patch: { monitor }, type: "channel" }),
    setMuted: (id, muted) =>
      dispatch({ id, patch: { muted }, type: "channel" }),
    setPan: (id, pan) => dispatch({ id, patch: { pan }, type: "channel" }),
    setSolo: (id, solo, soloOptions = {}) =>
      dispatch({
        exclusive: soloOptions.exclusive ?? false,
        id,
        solo,
        type: "solo",
      }),
    get state() {
      return state;
    },
  };
};
