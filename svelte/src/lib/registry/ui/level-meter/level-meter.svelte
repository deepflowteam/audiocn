<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { BallisticsInput } from "$lib/registry/lib/audio/ballistics.js";
  import type { TaperInput } from "$lib/registry/lib/audio/taper.js";
  import type {
    ChannelLevel,
    FrameSource,
    MeterFrame,
    MeterZone,
    Orientation,
  } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  import type { LevelMeterSize, LevelMeterVariant } from "./context.js";

  export interface LevelMeterProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    /** A meter source; the meter subscribes and paints itself without re-rendering. */
    source?: FrameSource<MeterFrame> | null;
    /** Mono peak level in dBFS, for declarative use. */
    peakDb?: number;
    /** Mono RMS level in dBFS, for declarative use. */
    rmsDb?: number;
    /** Levels per channel, for declarative multi-channel use. */
    channels?: ChannelLevel[];
    /** Tracks to render before data arrives. Default 1. */
    channelCount?: number;
    /** Bottom of the displayed range. Default −60. */
    minDb?: number;
    /** Top of the displayed range. Default 0. */
    maxDb?: number;
    /** Colour zones. Default ok / warn from −20 / clip from −9. */
    zones?: MeterZone[];
    /** How the meter moves. Default `peak`. */
    ballistics?: BallisticsInput;
    /** Scale law. Default `linear`. */
    taper?: TaperInput;
    orientation?: Orientation;
    /** `segmented` is an LED ladder. Default `solid`. */
    variant?: LevelMeterVariant;
    /** Segments for the `segmented` variant. Default 24. */
    segments?: number;
    size?: LevelMeterSize | null;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { useFrameSource } from "$lib/registry/hooks/use-frame-source.svelte.js";
  import { useReducedMotion } from "$lib/registry/hooks/use-reduced-motion.svelte.js";
  import { useVisibility } from "$lib/registry/hooks/use-visibility.svelte.js";
  import { resolveBallistics } from "$lib/registry/lib/audio/ballistics.js";
  import {
    DEFAULT_MAX_DB,
    DEFAULT_MIN_DB,
  } from "$lib/registry/lib/audio/decibels.js";
  import { createFrameTask } from "$lib/registry/lib/audio/frame-loop.js";
  import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
  import { resolveTaper } from "$lib/registry/lib/audio/taper.js";
  import { DEFAULT_ZONES } from "$lib/registry/lib/audio/zones.js";
  import { cn } from "$lib/utils.js";

  import { levelMeterVariants, setLevelMeter } from "./context.js";
  import LevelMeterBar from "./level-meter-bar.svelte";
  import LevelMeterChannel from "./level-meter-channel.svelte";
  import LevelMeterChannels from "./level-meter-channels.svelte";
  import LevelMeterHold from "./level-meter-hold.svelte";
  import LevelMeterTrack from "./level-meter-track.svelte";
  import {
    buildSegmentMask,
    buildZoneFill,
    createMeterPainter,
    parseLevels,
    serializeLevels,
  } from "./painter.js";
  import type { Box, MeterPainter, MeterScale } from "./painter.js";

  const DEFAULT_SEGMENTS = 24;

  const noop = () => {
    // Nothing to wake before the painter starts.
  };

  let {
    source,
    peakDb,
    rmsDb,
    channels,
    channelCount: channelCountProp,
    minDb: minDbProp,
    maxDb: maxDbProp,
    zones: zonesProp,
    ballistics: ballisticsProp,
    taper = "linear",
    orientation: orientationProp,
    variant = "solid",
    segments = DEFAULT_SEGMENTS,
    size: sizeProp,
    ref = $bindable(null),
    class: className,
    style,
    children,
    ...restProps
  }: LevelMeterProps = $props();

  // Explicit props win over the surrounding mixer or strip.
  const config = useAudioConfig();
  const ballistics = $derived(ballisticsProp ?? config.ballistics ?? "peak");
  const dimmed = $derived(config.dimmed ?? false);
  const maxDb = $derived(maxDbProp ?? config.maxDb ?? DEFAULT_MAX_DB);
  const minDb = $derived(minDbProp ?? config.minDb ?? DEFAULT_MIN_DB);
  const orientation = $derived(
    orientationProp ?? config.orientation ?? "horizontal"
  );
  const size = $derived(sizeProp ?? config.size ?? "default");
  const zones = $derived(zonesProp ?? config.zones ?? DEFAULT_ZONES);

  const reducedMotion = useReducedMotion();
  const frames = createFrameEmitter<MeterFrame>();
  const latest: Box<MeterFrame | null> = { current: null };
  const root: Box<HTMLElement | null> = {
    get current() {
      return ref;
    },
  };
  const channelElements = new Map<number, HTMLElement>();
  // Wakes the painter when something changed. A settled meter sleeps.
  let wake: () => void = noop;
  const visible = useVisibility(
    () => ref,
    (isVisible) => {
      if (isVisible) {
        wake();
      }
    }
  );
  let observedCount = $state<number | null>(null);

  const accept = (frame: MeterFrame) => {
    latest.current = frame;
    frames.emit(frame);
    wake();
  };

  const acceptAndCount = (frame: MeterFrame) => {
    accept(frame);
    const count = frame.channels.length;
    if (count > 0 && observedCount !== count) {
      observedCount = count;
    }
  };

  useFrameSource(() => source, acceptAndCount);

  const declarativeKey = $derived(serializeLevels(channels, peakDb, rmsDb));
  const declaredCount = $derived.by((): number | null => {
    if (channels) {
      return channels.length;
    }
    return declarativeKey === "" ? null : 1;
  });
  const channelCount = $derived(
    declaredCount ?? observedCount ?? channelCountProp ?? 1
  );
  const declared = $derived(source ? null : parseLevels(declarativeKey));

  $effect(() => {
    const frame = parseLevels(declarativeKey);
    if (frame) {
      untrack(() => accept(frame));
    }
  });

  const taperFn = $derived(resolveTaper(taper, minDb, maxDb));

  const registerChannel = (index: number, element: HTMLElement | null) => {
    if (element) {
      channelElements.set(index, element);
    } else {
      channelElements.delete(index);
    }
    wake();
  };

  const ballisticsKey = $derived(
    JSON.stringify(
      typeof ballistics === "string"
        ? ballistics
        : resolveBallistics(ballistics)
    )
  );

  // Scale changes (an inline zones array, a new range) reach the painter on
  // its next frame instead of rebuilding it and resetting the ballistics.
  const scale: MeterScale = $derived({ maxDb, minDb, taper: taperFn, zones });
  let painter: MeterPainter | null = null;

  $effect(() => {
    const key = ballisticsKey;
    const reduced = reducedMotion.current;
    return untrack(() => {
      const created = createMeterPainter({
        ballistics: JSON.parse(key) as BallisticsInput,
        channels: channelElements,
        latest,
        reducedMotion: reduced,
        root,
        scale,
        visible,
      });
      const task = createFrameTask(created.paint);
      painter = created;
      wake = task.wake;
      return () => {
        painter = null;
        wake = noop;
        task.stop();
      };
    });
  });

  // A new range or zones array reaches the painter, and repaints a meter that
  // had settled.
  $effect(() => {
    const next = scale;
    untrack(() => {
      painter?.setScale(next);
      wake();
    });
  });

  /** Paint a frame directly, for callers that own their own frame loop. */
  export const paint = (frame: MeterFrame) => {
    acceptAndCount(frame);
  };

  /** Drop the level and the peak hold to silence. */
  export const reset = () => {
    accept({ channels: [] });
  };

  const zoneFill = $derived(
    buildZoneFill(zones, taperFn, orientation, variant)
  );
  const segmentMask = $derived(
    variant === "segmented" ? buildSegmentMask(orientation, segments) : "none"
  );

  setLevelMeter({
    get channelCount() {
      return channelCount;
    },
    get declared() {
      return declared;
    },
    frames,
    get maxDb() {
      return maxDb;
    },
    get minDb() {
      return minDb;
    },
    get orientation() {
      return orientation;
    },
    registerChannel,
    get taper() {
      return taperFn;
    },
    get variant() {
      return variant;
    },
    get zones() {
      return zones;
    },
  });
</script>

<div
  bind:this={ref}
  aria-valuemax={maxDb}
  aria-valuemin={minDb}
  aria-valuenow={minDb}
  class={cn(levelMeterVariants({ orientation, size }), className)}
  data-dimmed={dimmed ? "" : undefined}
  data-orientation={orientation}
  data-size={size}
  data-slot="level-meter"
  data-variant={variant}
  role="meter"
  style="--meter-fill: {zoneFill}; --meter-mask: {segmentMask}; {style ?? ''}"
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <LevelMeterChannels>
      {#each { length: channelCount }, index (index)}
        <LevelMeterChannel {index}>
          <LevelMeterTrack>
            <LevelMeterBar />
            <LevelMeterHold />
          </LevelMeterTrack>
        </LevelMeterChannel>
      {/each}
    </LevelMeterChannels>
  {/if}
</div>
