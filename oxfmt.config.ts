import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    ".agents/**",
    ".claude/**",
    ".source/**",
    "public/r/**",
    // The Svelte port (fork only) formats itself with Prettier; see SVELTE.md.
    "svelte/**",
    "test-results/**",
    "playwright-report/**",
  ],
});
