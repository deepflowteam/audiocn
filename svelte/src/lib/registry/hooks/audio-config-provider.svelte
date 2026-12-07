<script lang="ts" module>
  import type { Snippet } from "svelte";

  import type { AudioConfig } from "./use-audio-config.svelte.js";

  export interface AudioConfigProviderProps {
    value: AudioConfig;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { setAudioConfig } from "./use-audio-config.svelte.js";

  let { value, children }: AudioConfigProviderProps = $props();

  /** Merges `value` over any config from a parent provider. */
  setAudioConfig(() => value);
</script>

{@render children?.()}
