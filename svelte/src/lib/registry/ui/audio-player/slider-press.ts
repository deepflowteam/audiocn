/**
 * Base UI's slider behaviour for a bits-ui Slider. Upstream builds on Base UI,
 * which reports the event behind a change and whether a press landed on the
 * track or drags the thumb, measures the pointer along the track, keeps the
 * thumb where it was grabbed, and steps by `largeStep` with Shift and Page
 * Up/Down. bits-ui hands over a value without its event, measures across its
 * whole root and moves the thumb's centre under the pointer. So bits-ui says
 * when the pointer moved, and this file says what that means.
 *
 * The same file sits next to every audiocn slider; keep the copies identical.
 */
export type SliderPressReason = "track-press" | "drag";

export interface SliderPressReading {
  /** Where the thumb belongs along the track, 0 (start) to 1 (end). */
  position: number;
  reason: SliderPressReason;
  event: PointerEvent;
}

export interface SliderPressOptions {
  /** The element the thumb travels along. */
  track: () => HTMLElement | null;
  vertical: () => boolean;
  /** Where the thumb is now, 0..1. */
  position: () => number;
  onDraggingChange: (dragging: boolean) => void;
}

interface Press {
  event: PointerEvent;
  /** Distance from the thumb's centre to the pointer when it was grabbed. */
  offset: number;
  reason: SliderPressReason;
}

/** Positions closer than this are the same place. */
const SAME_POSITION = 1e-9;

export const createSliderPress = (options: SliderPressOptions) => {
  let press: Press | null = null;
  let moved = false;
  let stopListening: (() => void) | null = null;

  const locate = (event: PointerEvent) => {
    const rect = options.track()?.getBoundingClientRect();
    const vertical = options.vertical();
    const size = (vertical ? rect?.height : rect?.width) ?? 0;
    if (!rect || size === 0) {
      return 0;
    }
    return vertical
      ? (rect.bottom - event.clientY) / size
      : (event.clientX - rect.left) / size;
  };

  const end = () => {
    if (!press) {
      return;
    }
    press = null;
    stopListening?.();
    stopListening = null;
    options.onDraggingChange(false);
  };

  /**
   * Call from a capture-phase `pointerdown` on the slider's control, so the
   * press is known before bits-ui, which listens on the document, moves.
   */
  const start = (event: PointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    end();
    const { target } = event;
    const onThumb =
      target instanceof Element && target.closest("[role='slider']") !== null;
    press = {
      event,
      offset: onThumb ? locate(event) - options.position() : 0,
      reason: onThumb ? "drag" : "track-press",
    };
    moved = false;
    const move = (next: PointerEvent) => {
      if (press) {
        press.event = next;
        press.reason = "drag";
      }
    };
    // Capture-phase, to run before bits-ui's own document listeners.
    document.addEventListener("pointermove", move, true);
    document.addEventListener("pointerup", end, true);
    document.addEventListener("pointercancel", end, true);
    stopListening = () => {
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", end, true);
      document.removeEventListener("pointercancel", end, true);
    };
    options.onDraggingChange(true);
  };

  /** The press in progress, or null when bits-ui moved on its own. */
  const read = (): SliderPressReading | null => {
    if (!press) {
      return null;
    }
    const position = Math.min(
      1,
      Math.max(0, locate(press.event) - press.offset)
    );
    if (Math.abs(position - options.position()) > SAME_POSITION) {
      moved = true;
    }
    return { event: press.event, position, reason: press.reason };
  };

  return {
    end,
    /** Whether the last press moved the thumb, so there is a value to commit. */
    moved: () => moved,
    read,
    start,
  };
};

const decimalPlaces = (value: number) => {
  if (value === 0) {
    return 0;
  }
  if (Math.abs(value) < 1) {
    const [mantissa = "", exponent = "0"] = value.toExponential().split("e-");
    return (
      (mantissa.split(".")[1]?.length ?? 0) + Number.parseInt(exponent, 10)
    );
  }
  return value.toString().split(".")[1]?.length ?? 0;
};

/** The nearest step from `min`, without the float noise of the sum. */
export const roundValueToStep = (value: number, step: number, min: number) => {
  const nearest = Math.round((value - min) / step) * step + min;
  return Number(
    nearest.toFixed(Math.max(decimalPlaces(step), decimalPlaces(min)))
  );
};

const KEY_DIRECTIONS: Record<string, number> = {
  ArrowDown: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  PageDown: -1,
  PageUp: 1,
};

export interface SliderKeyOptions {
  value: number;
  min: number;
  max: number;
  step: number;
  largeStep: number;
}

/**
 * Where a key press moves the value: arrows by `step`, Shift+arrows and Page
 * Up/Down by `largeStep`, Home and End to the ends. Null for other keys.
 */
export const sliderKeyTarget = (
  event: KeyboardEvent,
  { value, min, max, step, largeStep }: SliderKeyOptions
): number | null => {
  if (event.key === "Home") {
    return min;
  }
  if (event.key === "End") {
    return max;
  }
  const direction = KEY_DIRECTIONS[event.key];
  if (direction === undefined) {
    return null;
  }
  const large = event.shiftKey || event.key.startsWith("Page");
  const increment = large ? largeStep : step;
  const from = roundValueToStep(value, step, min);
  const places = Math.max(
    decimalPlaces(from),
    decimalPlaces(increment),
    decimalPlaces(min)
  );
  const next = Number((from + increment * direction).toFixed(places));
  return Math.min(max, Math.max(min, next));
};
