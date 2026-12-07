<script lang="ts">
  import { untrack } from "svelte";

  import { setAudioContext } from "$lib/registry/hooks/use-audio-context.svelte.js";

  import MusicPlayer from "../music-player.svelte";
  import type { MusicPlayerProps } from "../music-player.svelte";

  interface Props {
    player?: MusicPlayerProps;
    /** An AudioContextProvider around the player. */
    provided?: AudioContext;
  }

  let { player = {}, provided }: Props = $props();

  untrack(() => {
    if (provided) {
      setAudioContext(() => provided);
    }
  });
</script>

<MusicPlayer {...player} />
