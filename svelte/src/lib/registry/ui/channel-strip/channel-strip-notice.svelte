<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  import type { ChannelStripNoticeVariant } from "./context.js";

  export interface ChannelStripNoticeProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    variant?: ChannelStripNoticeVariant;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { channelStripNoticeVariants } from "./context.js";

  let {
    variant = "default",
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: ChannelStripNoticeProps = $props();
</script>

<div
  bind:this={ref}
  class={cn(channelStripNoticeVariants({ variant }), "w-full", className)}
  data-slot="channel-strip-notice"
  data-variant={variant}
  role={variant === "destructive" ? "alert" : "status"}
  {...restProps}
>
  {@render children?.()}
</div>
