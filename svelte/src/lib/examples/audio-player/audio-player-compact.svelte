<script lang="ts">
  import PauseIcon from "phosphor-svelte/lib/PauseIcon";
  import PlayIcon from "phosphor-svelte/lib/PlayIcon";

  import * as AudioPlayer from "$lib/registry/ui/audio-player/index.js";

  import { useDemoTracks } from "../_shared/use-demo-audio.svelte.js";

  const tracks = useDemoTracks();
  const track = $derived(tracks.at(1));
</script>

<AudioPlayer.Root
  class="w-full max-w-md rounded-full border py-1 pr-3 pl-1"
  src={track?.src}
>
  <AudioPlayer.Play class="size-8">
    {#snippet children({ playing })}
      {#if playing}
        <PauseIcon weight="fill" />
      {:else}
        <PlayIcon weight="fill" />
      {/if}
    {/snippet}
  </AudioPlayer.Play>
  <AudioPlayer.Seek />
  <AudioPlayer.Time type="remaining" />
  <AudioPlayer.Rate />
</AudioPlayer.Root>
