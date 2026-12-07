<script lang="ts" module>
  import type { ComponentProps } from "svelte";

  import type { Badge } from "$lib/registry/ui/badge/index.js";

  export type ChannelStripStatusTone =
    "default" | "live" | "muted" | "warning" | "error";

  export type ChannelStripStatusProps = ComponentProps<typeof Badge> & {
    tone?: ChannelStripStatusTone;
  };

  const STATUS_CLASS = {
    default: "",
    error: "",
    live: "bg-meter-ok/15 text-meter-ok-foreground",
    muted: "bg-channel-mute/15 text-channel-mute-foreground",
    warning: "bg-meter-warn/20 text-foreground",
  } as const;
</script>

<script lang="ts">
  import { Badge as BadgeComponent } from "$lib/registry/ui/badge/index.js";
  import { cn } from "$lib/utils.js";

  let {
    tone = "default",
    ref = $bindable(null),
    class: className,
    ...restProps
  }: ChannelStripStatusProps = $props();

  const variant = $derived.by((): "secondary" | "destructive" | "outline" => {
    if (tone === "error") {
      return "destructive";
    }
    if (tone === "default") {
      return "secondary";
    }
    return "outline";
  });
</script>

<BadgeComponent
  bind:ref
  class={cn("shrink-0", STATUS_CLASS[tone], className)}
  data-slot="channel-strip-status"
  data-tone={tone}
  {variant}
  {...restProps}
/>
