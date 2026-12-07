<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    AudioPlayerController,
    UseAudioPlayerOptions,
  } from "$lib/registry/hooks/use-audio-player.svelte.js";
  import type { WithElementRef } from "$lib/utils.js";

  export interface AudioPlayerProps
    extends
      WithElementRef<
        Omit<
          HTMLAttributes<HTMLDivElement>,
          "onplay" | "onpause" | "onended" | "onerror" | "ontimeupdate"
        >
      >,
      Omit<
        UseAudioPlayerOptions,
        "onPlay" | "onPause" | "onEnded" | "onError"
      > {
    /** Use an existing player from `useAudioPlayer` instead of an internal one. */
    player?: AudioPlayerController;
    onPlay?: () => void;
    onPause?: () => void;
    onEnded?: () => void;
    onError?: (error: MediaError | null) => void;
    onTimeUpdate?: (time: number) => void;
    /** Enables the previous button. */
    onPrevious?: () => void;
    /** Enables the next button. */
    onNext?: () => void;
    /** Keyboard shortcuts while focus is inside. Default true. */
    shortcuts?: boolean;
  }
</script>

<script lang="ts">
  import InternalPlayer from "./internal-player.svelte";
  import PlayerRoot from "./player-root.svelte";

  let {
    player,
    src,
    autoPlay,
    loop,
    volume,
    muted,
    playbackRate,
    preload,
    crossOrigin,
    onPlay,
    onPause,
    onEnded,
    onError,
    shortcuts = true,
    ref = $bindable(null),
    ...restProps
  }: AudioPlayerProps = $props();
</script>

{#if player}
  <PlayerRoot bind:ref {player} {shortcuts} {...restProps} />
{:else}
  <InternalPlayer
    options={() => ({
      autoPlay,
      crossOrigin,
      loop,
      muted,
      onEnded,
      onError,
      onPause,
      onPlay,
      playbackRate,
      preload,
      src,
      volume,
    })}
  >
    {#snippet render(internal)}
      <PlayerRoot bind:ref player={internal} {shortcuts} {...restProps} />
    {/snippet}
  </InternalPlayer>
{/if}
