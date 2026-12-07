<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type {
    FrameSource,
    MeterFrame,
    MeterZone,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface DbReadoutProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLSpanElement>>
  > {
    /** A level in dB, for declarative use. */
    value?: number;
    /** A meter source; the readout updates itself without re-rendering. */
    source?: FrameSource<MeterFrame> | null;
    /** Which measurement to show. Default `peak`. */
    measure?: "peak" | "rms";
    /** A channel index, or `max` for the loudest channel. Default `max`. */
    channel?: number | "max";
    /** How often the text changes. Default 250 ms. */
    intervalMs?: number;
    /** Show the highest value seen within this window. Default 0. */
    holdMs?: number;
    /** Digits after the decimal point. Default 1. */
    decimals?: number;
    /** Append " dB". Default true. */
    unit?: boolean;
    /** At or below this level, show "−∞". Default −60. */
    floorDb?: number;
    /** Zones used for `data-zone`. */
    zones?: MeterZone[];
    /** Replaces all formatting. */
    format?: (db: number) => string;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { formatDb, SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
  import { DEFAULT_ZONES, zoneForDb } from "$lib/registry/lib/audio/zones.js";
  import { cn } from "$lib/utils.js";

  import { createTicker, readChannel } from "./read-channel.js";

  const DEFAULT_INTERVAL_MS = 250;
  const DEFAULT_FLOOR_DB = -60;
  /** Two-digit levels, the widest a meter usually shows, on either side of 0. */
  const WIDEST_MAGNITUDE_DB = 88.8;

  const noop = () => {
    // Nothing to wake before the ticker starts.
  };

  let {
    value,
    source,
    measure = "peak",
    channel = "max",
    intervalMs = DEFAULT_INTERVAL_MS,
    holdMs = 0,
    decimals = 1,
    unit = true,
    floorDb = DEFAULT_FLOOR_DB,
    zones = DEFAULT_ZONES,
    format,
    ref = $bindable(null),
    class: className,
    style,
    ...restProps
  }: DbReadoutProps = $props();

  let peak = SILENCE_DB;
  let peakAt = 0;
  let shown: string | null = null;
  // Frames since the last tick, and the wake for a ticker that went quiet.
  let fresh = false;
  let wake: () => void = noop;

  const render = (db: number) =>
    format ? format(db) : formatDb(db, { decimals, floorDb, unit });

  const initialDb = $derived(value ?? SILENCE_DB);
  // Size for the widest text the readout can show, so it never changes width.
  // Values at or below the floor read as −∞, so measure just above it too.
  const widest = $derived.by(() => {
    const justAboveFloor = Number.isFinite(floorDb)
      ? floorDb + 10 ** -decimals
      : -WIDEST_MAGNITUDE_DB;
    return Math.max(
      ...[
        SILENCE_DB,
        justAboveFloor,
        -WIDEST_MAGNITUDE_DB,
        WIDEST_MAGNITUDE_DB,
      ].map((db) => render(db).length)
    );
  });

  useFrameSource(
    () => source,
    (frame) => {
      const db = readChannel(frame, measure, channel);
      const now = performance.now();
      if (db >= peak || now - peakAt > holdMs) {
        peak = db;
        peakAt = now;
      }
      fresh = true;
      wake();
    }
  );

  // Reads the latest props on each tick, so an inline format or zones array
  // doesn't restart the timer (and freeze the readout). Returns whether the
  // ticker still has work: a quiet source whose readout stopped changing lets
  // it stop, and the next frame starts it again.
  const tick = (): boolean => {
    const element = ref;
    if (!element) {
      return false;
    }
    const db = peak;
    const text = render(db);
    const changed = text !== shown;
    if (changed) {
      shown = text;
      if (element.firstChild) {
        element.firstChild.nodeValue = text;
      } else {
        element.textContent = text;
      }
      element.dataset.zone = zoneForDb(db, zones);
      element.toggleAttribute("data-silent", db <= floorDb);
    }
    // Without a hold, a source that stops sending frames falls to −∞.
    if (holdMs === 0) {
      peak = SILENCE_DB;
    }
    const wasFresh = fresh;
    fresh = false;
    return changed || wasFresh;
  };

  $effect(() => {
    const current = source;
    const ms = intervalMs;
    if (!current) {
      return;
    }
    return untrack(() => {
      // The first tick always writes, whatever the span shows now.
      shown = null;
      const ticker = createTicker(tick, ms);
      wake = ticker.wake;
      ticker.wake();
      return () => {
        wake = noop;
        ticker.stop();
      };
    });
  });
</script>

<!--
  The ticker writes text Svelte does not know about. Switching between a
  source and a value swaps the span, so a value never shows the last live
  level and a returning source starts from a fresh first paint.
-->
{#key source ? "source" : "value"}
  <span
    bind:this={ref}
    class={cn(
      "inline-block min-w-(--db-readout-width) text-end font-mono tabular-nums",
      className
    )}
    data-silent={initialDb <= floorDb ? "" : undefined}
    data-slot="db-readout"
    data-zone={zoneForDb(initialDb, zones)}
    style="--db-readout-width: {widest}ch; {style ?? ''}"
    {...restProps}
  >
    {render(initialDb)}
  </span>
{/key}
