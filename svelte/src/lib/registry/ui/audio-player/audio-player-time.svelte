<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export type AudioPlayerTimeType = "current" | "remaining" | "duration";

  export interface AudioPlayerTimeProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLSpanElement>>
  > {
    /** Default `current`. */
    type?: AudioPlayerTimeType;
    format?: (seconds: number, type: AudioPlayerTimeType) => string;
  }
</script>

<script lang="ts">
  import { formatTime } from "$lib/registry/lib/audio/time.js";
  import { cn } from "$lib/utils.js";

  import { useAudioPlayerPart } from "./context.js";

  const defaultTimeFormat = (seconds: number, type: AudioPlayerTimeType) =>
    formatTime(seconds, { remaining: type === "remaining" });

  let {
    type = "current",
    format = defaultTimeFormat,
    ref = $bindable(null),
    class: className,
    style,
    ...restProps
  }: AudioPlayerTimeProps = $props();

  const context = useAudioPlayerPart("AudioPlayerTime");
  const player = $derived(context.player);
  // As wide as the longest time this track can show, so it never shifts.
  const timeWidth = $derived(
    Math.max(format(0, type).length, format(player.duration, type).length)
  );
  const seconds = $derived.by(() => {
    if (type === "duration") {
      return player.duration;
    }
    if (type === "remaining") {
      return Math.max(0, player.duration - player.currentTime);
    }
    return player.currentTime;
  });
</script>

<span
  bind:this={ref}
  class={cn(
    "inline-block min-w-(--audio-player-time-width) text-end font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums",
    className
  )}
  data-slot="audio-player-time"
  data-type={type}
  style="--audio-player-time-width: {timeWidth}ch; {style ?? ''}"
  {...restProps}
>
  {format(seconds, type)}
</span>
