import { createDemoSignal } from "./use-demo-signal.core.js";
import type { DemoSignal, DemoSignalOptions } from "./use-demo-signal.core.js";

export { createDemoSignal } from "./use-demo-signal.core.js";
export type {
  DemoSignal,
  DemoSignalKind,
  DemoSignalOptions,
} from "./use-demo-signal.core.js";

/**
 * A synthetic signal for previews, prototypes and tests. Pass the options as
 * a getter so changes reach the running signal:
 * `useDemoSignal(() => ({ kind, playing }))`.
 */
export const useDemoSignal = (
  options: () => DemoSignalOptions = () => ({})
): DemoSignal => {
  const signal = createDemoSignal();

  $effect(() => {
    const {
      bands,
      channels,
      gainDb,
      historyIntervalMs,
      historySize,
      kind,
      playing,
      seed,
    } = options();
    signal.configure({
      bands,
      channels,
      gainDb,
      historyIntervalMs,
      historySize,
      kind,
      playing,
      seed,
    });
  });

  return signal;
};
