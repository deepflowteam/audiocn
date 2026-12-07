<!-- Owns the player when AudioPlayer gets no `player`, like React's InternalPlayer. -->
<script lang="ts">
  import type { Snippet } from "svelte";

  import { useAudioPlayer } from "$lib/registry/hooks/use-audio-player.svelte.js";
  import type {
    AudioPlayerController,
    UseAudioPlayerOptions,
  } from "$lib/registry/hooks/use-audio-player.svelte.js";

  let {
    options,
    render,
  }: {
    options: () => UseAudioPlayerOptions;
    render: Snippet<[AudioPlayerController]>;
  } = $props();

  const player = useAudioPlayer(() => options());
</script>

{@render render(player)}
