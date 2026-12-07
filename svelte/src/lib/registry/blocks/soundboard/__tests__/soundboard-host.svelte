<script lang="ts">
  import { untrack } from "svelte";

  import { setAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";

  import Soundboard from "../soundboard.svelte";
  import type { SoundboardProps } from "../soundboard.svelte";

  interface Props {
    soundboard?: SoundboardProps;
    /** An AudioContextProvider around the board. */
    provided?: AudioContext;
  }

  let { soundboard = {}, provided }: Props = $props();

  untrack(() => {
    if (provided) {
      setAudioContext(() => provided);
    }
  });
</script>

<Soundboard {...soundboard} />
