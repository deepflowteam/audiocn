<script lang="ts">
  import type { AudioPlayerController } from "$lib/registry/hooks/use-audio-player.svelte.js";

  import AudioPlayerPlay from "../audio-player-play.svelte";
  import AudioPlayerSeek from "../audio-player-seek.svelte";
  import AudioPlayerTime from "../audio-player-time.svelte";
  import AudioPlayer from "../audio-player.svelte";

  let {
    player,
    parts,
  }: {
    player: AudioPlayerController;
    parts: "transport" | "focus" | "seek";
  } = $props();
</script>

<AudioPlayer {player}>
  {#if parts === "transport"}
    <AudioPlayerPlay />
    <AudioPlayerTime />
    <AudioPlayerTime type="remaining" />
  {:else if parts === "seek"}
    <AudioPlayerSeek />
  {:else}
    <span tabindex="-1">focus target</span>
  {/if}
</AudioPlayer>
