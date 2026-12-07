<script lang="ts">
  import MusicPlayer from "$lib/registry/blocks/music-player/music-player.svelte";

  import { useDemoTracks } from "../_shared/use-demo-audio.svelte.js";

  const tracks = useDemoTracks();
</script>

{#if tracks.length === 0}
  <p class="text-sm text-muted-foreground">Preparing tracks…</p>
{:else}
  <MusicPlayer class="w-full max-w-md" {tracks} />
{/if}
