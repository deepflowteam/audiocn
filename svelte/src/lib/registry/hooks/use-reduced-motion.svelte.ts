import { prefersReducedMotion } from "svelte/motion";

/**
 * Whether the user asked the system to reduce motion, in `.current`. False
 * on the server. Svelte's own `prefersReducedMotion`, under the name the
 * React hooks use.
 */
export const useReducedMotion = (): { readonly current: boolean } =>
  prefersReducedMotion;
