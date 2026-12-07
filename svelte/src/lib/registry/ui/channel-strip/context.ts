import { createContext } from "svelte";
import { tv } from "tailwind-variants";
import type { VariantProps } from "tailwind-variants";

import type { Orientation } from "$lib/registry/lib/audio/types.js";

export interface ChannelStripContextValue {
  readonly orientation: Orientation;
  readonly titleId: string;
  readonly muted: boolean;
  readonly solo: boolean;
  readonly dimmed: boolean;
}

const [getChannelStrip, setChannelStrip] =
  createContext<ChannelStripContextValue>();

export { setChannelStrip };

export const useChannelStripContext = (
  part: string
): ChannelStripContextValue => {
  try {
    return getChannelStrip();
  } catch {
    throw new Error(`${part} must be used inside ChannelStrip.`);
  }
};

/** The state of the surrounding channel strip, for custom parts. */
export const useChannelStrip = (): ChannelStripContextValue =>
  useChannelStripContext("useChannelStrip");

export const channelStripVariants = tv({
  base: "group/channel-strip data-selected:ring-ring/40 relative min-w-0 transition-[opacity,box-shadow] outline-none data-disabled:opacity-60 data-selected:ring-2",
  defaultVariants: {
    orientation: "horizontal",
    variant: "default",
  },
  variants: {
    orientation: {
      // A row measures itself, so it can stack its header on narrow widths.
      horizontal: "@container/channel-strip w-full",
      // Console strips keep their width and let the mixer scroll instead.
      vertical:
        "flex h-full min-h-72 w-[var(--channel-strip-width,6.5rem)] shrink-0 flex-col",
    },
    variant: {
      card: "bg-card text-card-foreground rounded-xl border p-3 shadow-xs",
      default: "bg-muted/40 rounded-xl p-3",
      ghost: "p-2",
      master: "bg-muted/60 ring-primary/10 rounded-xl border p-3 ring-1",
    },
  },
});

/**
 * The grid the parts place themselves on, by area name. A row stacks its
 * header above the meter and fader until the strip is 36rem wide. The fader
 * row exists only when a fader does: an empty one would leave the meter in
 * the top half of the header and the value beside it.
 */
export const channelStripLayoutVariants = tv({
  base: "grid gap-x-3 gap-y-1.5",
  defaultVariants: { orientation: "horizontal" },
  variants: {
    orientation: {
      horizontal: [
        "w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center [grid-template-areas:'header_header_header'_'meter_value_controls']",
        "has-[>[data-slot=channel-strip-notice]]:[grid-template-areas:'header_header_header'_'meter_value_controls'_'notice_notice_notice']",
        "has-[>[data-slot=channel-strip-fader]]:[grid-template-areas:'header_header_header'_'meter_value_controls'_'fader_value_controls']",
        "has-[>[data-slot=channel-strip-fader]]:has-[>[data-slot=channel-strip-notice]]:[grid-template-areas:'header_header_header'_'meter_value_controls'_'fader_value_controls'_'notice_notice_notice']",
        "@xl/channel-strip:grid-cols-[minmax(0,var(--channel-strip-header-width,12rem))_minmax(0,1fr)_auto_auto] @xl/channel-strip:[grid-template-areas:'header_meter_value_controls']",
        "@xl/channel-strip:has-[>[data-slot=channel-strip-notice]]:[grid-template-areas:'header_meter_value_controls'_'notice_notice_notice_notice']",
        "@xl/channel-strip:has-[>[data-slot=channel-strip-fader]]:[grid-template-areas:'header_meter_value_controls'_'header_fader_value_controls']",
        "@xl/channel-strip:has-[>[data-slot=channel-strip-fader]]:has-[>[data-slot=channel-strip-notice]]:[grid-template-areas:'header_meter_value_controls'_'header_fader_value_controls'_'notice_notice_notice_notice']",
      ],
      vertical:
        "flex-1 grid-cols-[1fr_auto_auto_1fr] grid-rows-[auto_minmax(0,1fr)_auto_auto_auto] justify-items-center [grid-template-areas:'header_header_header_header'_'._meter_fader_.'_'value_value_value_value'_'controls_controls_controls_controls'_'notice_notice_notice_notice']",
    },
  },
});

export type ChannelStripVariant = NonNullable<
  VariantProps<typeof channelStripVariants>["variant"]
>;

export const channelStripNoticeVariants = tv({
  base: "flex min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs [grid-area:notice] [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "bg-muted text-muted-foreground",
      destructive: "bg-destructive/10 text-destructive",
      warning: "bg-meter-warn/15 text-foreground",
    },
  },
});

export type ChannelStripNoticeVariant = NonNullable<
  VariantProps<typeof channelStripNoticeVariants>["variant"]
>;
