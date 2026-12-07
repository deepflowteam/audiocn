<script lang="ts" module>
  import type { AudioPlayerButtonProps } from "./player-button.svelte";

  export interface AudioPlayerRateProps extends AudioPlayerButtonProps {
    rates?: number[];
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { DEFAULT_RATES, useAudioPlayerPart } from "./context.js";
  import PlayerButton from "./player-button.svelte";

  let {
    rates = DEFAULT_RATES,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: AudioPlayerRateProps = $props();

  const context = useAudioPlayerPart("AudioPlayerRate");
  const player = $derived(context.player);
  const next = $derived(
    rates[(rates.indexOf(player.playbackRate) + 1) % rates.length] ?? 1
  );
  const rateWidth = $derived(
    Math.max(...rates.map((rate) => `${rate}×`.length))
  );
</script>

{#snippet rate()}
  <span
    class="inline-block min-w-(--rate-width) text-center font-mono text-xs tabular-nums"
    style="--rate-width: {rateWidth}ch"
  >
    {player.playbackRate}×
  </span>
{/snippet}

<PlayerButton
  bind:ref
  action={() => player.setPlaybackRate(next)}
  children={children ?? rate}
  label={`Playback speed ${player.playbackRate}×`}
  dataSlot="audio-player-rate"
  {...restProps}
  class={cn("w-auto px-2", className)}
/>
