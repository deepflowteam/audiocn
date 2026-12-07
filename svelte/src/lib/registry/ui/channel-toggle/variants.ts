import { tv } from "tailwind-variants";
import type { VariantProps } from "tailwind-variants";

export const channelToggleVariants = tv({
  base: "group/channel-toggle inline-flex shrink-0 items-center justify-center gap-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  defaultVariants: {
    size: "default",
    tone: "neutral",
    variant: "default",
  },
  variants: {
    size: {
      default: "h-7 min-w-7 px-1.5",
      icon: "size-7",
      lg: "h-8 min-w-8 px-2",
      sm: "h-6 min-w-6 px-1",
    },
    tone: {
      monitor:
        "data-pressed:border-channel-monitor/40 data-pressed:bg-channel-monitor/15 data-pressed:text-channel-monitor-foreground",
      mute: "data-pressed:border-channel-mute/40 data-pressed:bg-channel-mute/15 data-pressed:text-channel-mute-foreground",
      neutral: "data-pressed:bg-foreground data-pressed:text-background",
      solo: "data-pressed:border-channel-solo/50 data-pressed:bg-channel-solo/20 data-pressed:text-channel-solo-foreground",
    },
    variant: {
      default: "bg-muted text-muted-foreground hover:text-foreground",
      ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
      outline:
        "border border-border bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
    },
  },
});

export type ChannelToggleVariants = VariantProps<typeof channelToggleVariants>;
