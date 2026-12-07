<script lang="ts" module>
  import type { Snippet } from "svelte";

  import type { AudioPlayerButtonProps } from "./player-button.svelte";

  export interface AudioPlayerPlayProps extends Omit<
    AudioPlayerButtonProps,
    "children"
  > {
    /** The button's content, given the playback state. */
    children?: Snippet<[{ playing: boolean; loading: boolean }]>;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    ref = $bindable(null),
    class: className,
    children,
    disabled,
    ...restProps
  }: AudioPlayerPlayProps = $props();

  const context = useAudioPlayerPart("AudioPlayerPlay");
  const player = $derived(context.player);
  const loading = $derived(player.status === "loading");
</script>

{#snippet content()}
  {@render children?.({ loading, playing: player.playing })}
{/snippet}

<PlayerButton
  bind:ref
  action={() => {
    player.toggle();
  }}
  children={children ? content : undefined}
  class={cn(
    "size-10 bg-primary text-primary-foreground hover:bg-primary/85",
    className
  )}
  disabled={disabled ?? (player.status === "idle" || player.status === "error")}
  label={player.playing ? "Pause" : "Play"}
  dataSlot="audio-player-play"
  state={{ loading, playing: player.playing }}
  {...restProps}
/>
