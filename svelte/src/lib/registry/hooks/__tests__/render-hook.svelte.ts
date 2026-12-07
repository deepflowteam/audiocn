import { render } from "@testing-library/svelte";
import { flushSync } from "svelte";

import HookHost from "./hook-host.svelte";

/**
 * Props a test changes between "renders", like React's `rerender(props)`:
 * assigning `current` hands the hook the new value and flushes its effects.
 */
export const createProps = <T>(initial: T): { current: T } => {
  let current = $state.raw(initial);
  return {
    get current() {
      return current;
    },
    set current(next) {
      current = next;
      flushSync();
    },
  };
};

/**
 * Calls `hook` while a host component initialises, the counterpart of
 * `renderHook` from `@testing-library/react`. Effects have run on return.
 */
export const renderHook = <T>(
  hook: () => T,
  { context }: { context?: AudioContext } = {}
): { readonly result: T; unmount: () => void } => {
  let result: T | undefined;
  const view = render(HookHost<T>, {
    props: {
      audioContext: context,
      hook,
      onResult: (value: T) => {
        result = value;
      },
    },
  });
  flushSync();
  return {
    get result() {
      return result as T;
    },
    unmount: () => {
      view.unmount();
      flushSync();
    },
  };
};
