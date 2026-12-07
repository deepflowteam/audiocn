import { createContext } from "svelte";
import { tv } from "tailwind-variants";
import type { VariantProps } from "tailwind-variants";

import { clamp } from "$lib/registry/lib/audio/decibels.js";

export type SoundPadMode = "one-shot" | "toggle" | "hold" | "loop";

export interface PadHandlers {
  press: () => void;
  release: () => void;
}

export interface SoundPadGridContextValue {
  readonly hotkeys: boolean;
  register: (hotkey: string, handlers: PadHandlers) => () => void;
}

const [getSoundPadGrid, setSoundPadGrid] =
  createContext<SoundPadGridContextValue>();

export { setSoundPadGrid };

/** The surrounding grid, or null for a pad on its own. */
export const useSoundPadGrid = (): SoundPadGridContextValue | null => {
  try {
    return getSoundPadGrid();
  } catch {
    return null;
  }
};

export interface SoundPadContextValue {
  readonly hotkey?: string;
  readonly playing: boolean;
}

const NO_PAD: SoundPadContextValue = { playing: false };

const [getSoundPad, setSoundPad] = createContext<SoundPadContextValue>();

export { setSoundPad };

/** The surrounding pad's state, or not playing outside one. */
export const useSoundPad = (): SoundPadContextValue => {
  try {
    return getSoundPad();
  } catch {
    return NO_PAD;
  }
};

export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName));

export const moveFocus = (
  event: KeyboardEvent & { currentTarget: HTMLElement }
): void => {
  // data-sound-pad, not data-slot: a trigger rendering the pad replaces its slot.
  const pads = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[data-sound-pad]"),
  ];
  const index = pads.indexOf(event.target as HTMLElement);
  if (index === -1) {
    return;
  }
  const perRow = Math.max(
    1,
    pads.filter((pad) => pad.offsetTop === pads[0]?.offsetTop).length
  );
  const moves: Record<string, number> = {
    ArrowDown: perRow,
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -perRow,
  };
  const offset = moves[event.key];
  if (offset === undefined) {
    return;
  }
  const next = pads[clamp(index + offset, 0, pads.length - 1)];
  if (next) {
    event.preventDefault();
    next.focus();
  }
};

export const soundPadVariants = tv({
  base: "group/sound-pad focus-visible:ring-ring/40 relative flex flex-col items-start justify-between gap-2 overflow-hidden rounded-xl p-3 text-left transition-[background-color,box-shadow,transform] outline-none select-none [--pad-accent:var(--primary)] focus-visible:ring-3 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 data-loading:opacity-60 data-playing:ring-2 data-playing:ring-(--pad-accent)",
  defaultVariants: { size: "default", variant: "default" },
  variants: {
    size: {
      default: "min-h-24",
      lg: "min-h-32 p-4",
      sm: "min-h-16 p-2",
    },
    variant: {
      default:
        "bg-[color-mix(in_oklch,var(--pad-accent)_14%,var(--muted))] hover:bg-[color-mix(in_oklch,var(--pad-accent)_22%,var(--muted))]",
      ghost: "hover:bg-muted",
      outline: "hover:bg-muted border bg-transparent",
    },
  },
});

export type SoundPadSize = NonNullable<
  VariantProps<typeof soundPadVariants>["size"]
>;
export type SoundPadVariant = NonNullable<
  VariantProps<typeof soundPadVariants>["variant"]
>;
