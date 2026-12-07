<!-- React's PlayerRoot: the group, its context and the shortcuts, for either player. -->
<script lang="ts">
  import { untrack } from "svelte";

  import type { AudioPlayerController } from "$lib/registry/hooks/use-audio-player.svelte.js";
  import { cn } from "$lib/utils.js";

  import type { AudioPlayerProps } from "./audio-player.svelte";
  import { setAudioPlayer, shortcutFor } from "./context.js";

  type PlayerRootProps = Omit<
    AudioPlayerProps,
    | "player"
    | "src"
    | "autoPlay"
    | "loop"
    | "volume"
    | "muted"
    | "playbackRate"
    | "preload"
    | "crossOrigin"
    | "onPlay"
    | "onPause"
    | "onEnded"
    | "onError"
  > & { player: AudioPlayerController };

  let {
    player,
    onPrevious,
    onNext,
    onTimeUpdate,
    shortcuts,
    ref = $bindable(null),
    class: className,
    children,
    onkeydown,
    ...restProps
  }: PlayerRootProps = $props();

  setAudioPlayer({
    get onNext() {
      return onNext;
    },
    get onPrevious() {
      return onPrevious;
    },
    get player() {
      return player;
    },
  });

  // Reports time changes, not every update of a parent with an inline
  // callback. A derived, so a new props object with the same time is no
  // change.
  const currentTime = $derived(player.currentTime);

  $effect(() => {
    const time = currentTime;
    untrack(() => onTimeUpdate?.(time));
  });

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }
  ) => {
    onkeydown?.(event);
    if (
      !shortcuts ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey
    ) {
      return;
    }
    const action = shortcutFor(event, player);
    if (action) {
      event.preventDefault();
      action();
    }
  };
</script>

<div
  bind:this={ref}
  class={cn(
    "group/audio-player flex flex-wrap items-center gap-x-3 gap-y-2 outline-none",
    className
  )}
  data-ended={player.status === "ended" ? "" : undefined}
  data-error={player.status === "error" ? "" : undefined}
  data-loading={player.status === "loading" ? "" : undefined}
  data-muted={player.muted ? "" : undefined}
  data-paused={player.playing ? undefined : ""}
  data-playing={player.playing ? "" : undefined}
  data-slot="audio-player"
  onkeydown={handleKeyDown}
  role="group"
  {...restProps}
>
  {@render children?.()}
</div>
