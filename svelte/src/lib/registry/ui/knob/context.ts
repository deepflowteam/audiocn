import { createContext } from "svelte";
import { tv } from "tailwind-variants";

import { clamp } from "$lib/registry/lib/audio/decibels.js";
import type { Taper } from "$lib/registry/lib/audio/types.js";

export const VIEWBOX = 100;
export const CENTER = 50;
export const RADIUS = 40;
export const FINE_FACTOR = 0.1;
const PRECISION = 1e6;
const DEGREES_TO_RADIANS = Math.PI / 180;
const HALF_TURN = 180;

export type KnobChangeReason =
  "drag" | "keyboard" | "wheel" | "reset" | "input";

export interface KnobChangeDetails {
  reason: KnobChangeReason;
  event?: Event;
}

export interface KnobContextValue {
  readonly value: number;
  readonly position: number;
  readonly originPosition: number;
  readonly arc: number;
  readonly labelId: string;
  readonly disabled: boolean;
  readonly format: (value: number) => string;
  readonly parse: (text: string) => number | null;
  /** Characters in the widest value, for a steady value label. */
  readonly valueWidth: number;
  /** A typed value is being entered in KnobValue. */
  readonly editing: boolean;
  setEditing: (editing: boolean) => void;
}

const [getKnob, setKnob] = createContext<KnobContextValue>();

export { setKnob };

export const useKnob = (part: string): KnobContextValue => {
  try {
    return getKnob();
  } catch {
    throw new Error(`${part} must be used inside Knob.`);
  }
};

export interface DialContextValue {
  /** The turn shown by the cap and pointer: degrees clockwise from 12 o'clock. */
  readonly angle: number;
  /** The cap inside reports its outer radius, or null when it goes away. */
  readonly onCapRadiusChange: ((radius: number | null) => void) | undefined;
}

const [getDial, setDial] = createContext<DialContextValue>();

export { setDial };

export const useDial = (part: string): DialContextValue => {
  try {
    return getDial();
  } catch {
    throw new Error(`${part} must be used inside a dial, like KnobDial.`);
  }
};

export interface KnobDialContextValue {
  change: (value: number, details: KnobChangeDetails) => void;
  commit: (value: number) => void;
  readonly dragDirection: "vertical" | "horizontal" | "circular";
  readonly fineStep: number;
  readonly largeStep: number;
  /** The value right now, for event handlers. */
  readonly latest: number;
  readonly max: number;
  readonly min: number;
  quantize: (value: number, increment: number) => number;
  readonly resetValue: number;
  readonly sensitivity: number;
  readonly step: number;
  readonly taper: Taper;
  readonly allowWheel: boolean;
  /** KnobScale reports its long ticks, so the click sound lands on them. */
  setDetents: (positions: readonly number[] | null) => void;
}

const [getKnobDial, setKnobDial] = createContext<KnobDialContextValue>();

export { setKnobDial };

export const useKnobDial = (): KnobDialContextValue => {
  try {
    return getKnobDial();
  } catch {
    throw new Error("KnobDial must be used inside Knob.");
  }
};

export const roundValue = (value: number) =>
  Math.round(value * PRECISION) / PRECISION;

/** Points along the range sampled to find the widest value text. */
const WIDTH_SAMPLES = 24;

/** Characters in the widest value along the range, so the value keeps one width. */
export const widestValue = (
  format: (value: number) => string,
  taper: Taper,
  snap: (value: number) => number
) => {
  let widest = 0;
  for (let index = 0; index <= WIDTH_SAMPLES; index += 1) {
    const sample = snap(taper.toValue(index / WIDTH_SAMPLES));
    widest = Math.max(widest, format(sample).length);
  }
  return widest;
};

const NUMBER = /[-+]?(?:\d+\.?\d*|\.\d+)/u;
const THOUSANDS = /\d\s*k/iu;
const THOUSAND = 1000;

/** The first number in the text. "−" counts as a minus and "k" as thousands. */
export const parseKnobValue = (text: string): number | null => {
  const normalized = text.replaceAll("−", "-");
  const match = NUMBER.exec(normalized);
  if (!match) {
    return null;
  }
  const number = Number(match[0]);
  return THOUSANDS.test(normalized) ? number * THOUSAND : number;
};

export const angleFor = (position: number, arc: number) =>
  -arc / 2 + position * arc;

/** Coordinates are rounded so server and browser trigonometry agree on hydration. */
const COORDINATE_PRECISION = 1e4;
const roundCoordinate = (value: number) =>
  Math.round(value * COORDINATE_PRECISION) / COORDINATE_PRECISION;

export const pointAt = (angle: number, radius: number) => {
  const radians = angle * DEGREES_TO_RADIANS;
  return {
    x: roundCoordinate(CENTER + radius * Math.sin(radians)),
    y: roundCoordinate(CENTER - radius * Math.cos(radians)),
  };
};

export const arcPath = (
  fromAngle: number,
  toAngle: number,
  radius = RADIUS
) => {
  const start = Math.min(fromAngle, toAngle);
  const end = Math.max(fromAngle, toAngle);
  if (end - start < 0.01) {
    return "";
  }
  const from = pointAt(start, radius);
  const to = pointAt(end, radius);
  const largeArc = end - start > HALF_TURN ? 1 : 0;
  return `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y}`;
};

export const keyTarget = (
  key: string,
  current: number,
  increment: number,
  dial: KnobDialContextValue
): number | null => {
  const targets: Record<string, number> = {
    ArrowDown: current - increment,
    ArrowLeft: current - increment,
    ArrowRight: current + increment,
    ArrowUp: current + increment,
    End: dial.max,
    Home: dial.min,
    PageDown: current - dial.largeStep,
    PageUp: current + dial.largeStep,
  };
  return targets[key] ?? null;
};

export const incrementFor = (
  event: { altKey: boolean; shiftKey: boolean },
  dial: KnobDialContextValue
) => {
  if (event.altKey) {
    return dial.fineStep;
  }
  return event.shiftKey ? dial.largeStep : dial.step;
};

export interface DragState {
  x: number;
  y: number;
  position: number;
  /** The pointer's angle around the dial, or null too close to its centre. */
  angle: number | null;
}

/** Share of the dial's radius around its centre where the angle is too jumpy to read. */
const DEAD_ZONE = 0.25;

/** The pointer's angle around the dial centre, clockwise from 12 o'clock. */
const pointerAngle = (
  event: { clientX: number; clientY: number },
  element: HTMLElement
): number | null => {
  const rect = element.getBoundingClientRect();
  const x = event.clientX - (rect.left + rect.width / 2);
  const y = event.clientY - (rect.top + rect.height / 2);
  if (Math.hypot(x, y) < (rect.width / 2) * DEAD_ZONE) {
    return null;
  }
  return Math.atan2(x, -y) / DEGREES_TO_RADIANS;
};

/** The pointer's angle for circular drags; other drags only need its position. */
export const dragAngle = (
  event: PointerEvent & { currentTarget: HTMLElement },
  dial: KnobDialContextValue
) =>
  dial.dragDirection === "circular"
    ? pointerAngle(event, event.currentTarget)
    : null;

/** The shortest turn from one angle to another, in -180..180 degrees. */
const turnBetween = (from: number, to: number) =>
  ((to - from + HALF_TURN * 3) % (HALF_TURN * 2)) - HALF_TURN;

/**
 * The next position, from the movement since the last pointer event, so
 * pressing or releasing Shift mid-drag changes the speed without a jump.
 * Circular drags add the turn since the last event, so the knob turns from
 * where it is grabbed and stops at its ends instead of wrapping across the gap.
 */
export const dragPosition = (
  event: PointerEvent,
  last: DragState,
  angle: number | null,
  dial: KnobDialContextValue,
  arc: number
) => {
  const fine = event.shiftKey ? FINE_FACTOR : 1;
  if (dial.dragDirection === "circular") {
    if (last.angle === null || angle === null) {
      return last.position;
    }
    const turn = turnBetween(last.angle, angle);
    return clamp(last.position + (turn / arc) * fine, 0, 1);
  }
  const delta =
    dial.dragDirection === "vertical"
      ? last.y - event.clientY
      : event.clientX - last.x;
  return clamp(last.position + (delta / dial.sensitivity) * fine, 0, 1);
};

/** Radii of the volume dial, in view box units. */
export const SCALE = {
  label: 47.5,
  labelSize: 4.5,
  majorInner: 34.5,
  majorOuter: 43.5,
  minorInner: 35.5,
  minorOuter: 40.5,
} as const;
/**
 * Radii of the cap, in view box units: inside a KnobScale by default, or
 * filling the inside of a KnobTrack when mini. The shadow starts at `haloFrom`
 * of the halo's radius.
 */
export const CAP = {
  default: {
    bezel: 25.5,
    face: 22.5,
    halo: 34,
    haloFrom: 0.6,
    rim: 23.3,
  },
  mini: {
    bezel: 32,
    face: 28.2,
    halo: 36,
    haloFrom: 0.8,
    rim: 29.2,
  },
} as const;
/** The default cap's indicator dot. */
export const CAP_DOT = { distance: 17, radius: 1.6 } as const;
/** The mini cap's engraved indicator line, which reads at small sizes. */
export const CAP_LINE = {
  inner: 8.5,
  lip: 0.6,
  outer: 23,
  width: 3.4,
} as const;
/** Ticks this close to the lit range's ends still count as lit. */
export const TICK_EPSILON = 1e-9;

export type KnobCapVariant = "default" | "mini";

export const knobCapVariants = tv({
  base: "[--knob-cap-metal:var(--color-white)] [--knob-cap-shade:var(--color-black)]",
  defaultVariants: { variant: "default" },
  variants: {
    variant: {
      default: "[--knob-cap-pitch:0.3px]",
      mini: "[--knob-cap-pitch:0.9px]",
    },
  },
});

export const knobVariants = tv({
  base: "group/knob inline-flex flex-col items-center gap-1.5 select-none data-disabled:opacity-50",
  defaultVariants: { size: "default" },
  variants: {
    size: {
      default: "[--knob-size:3rem]",
      lg: "[--knob-size:4rem]",
      sm: "[--knob-size:2.25rem]",
    },
  },
});

/** Positions this close to a detent count as on it. */
const DETENT_EPSILON = 1e-9;

/** Whether moving between positions reaches or passes a detent. */
export const reachesDetent = (
  detents: readonly number[],
  from: number,
  to: number
) =>
  detents.some((detent) =>
    from < to
      ? detent > from + DETENT_EPSILON && detent <= to + DETENT_EPSILON
      : detent < from - DETENT_EPSILON && detent >= to - DETENT_EPSILON
  );

/** Whether moving between values reaches or passes a multiple of `every`. */
export const reachesMultiple = (
  from: number,
  to: number,
  min: number,
  every: number
) => {
  const start = roundValue((from - min) / every);
  const end = roundValue((to - min) / every);
  return from < to
    ? Math.floor(end) > Math.floor(start)
    : Math.ceil(start) > Math.ceil(end);
};
