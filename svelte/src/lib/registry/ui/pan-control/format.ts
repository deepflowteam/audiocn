import { tv } from "tailwind-variants";

const PERCENT = 100;

/** "L30", "C", "R30". */
export const formatPan = (value: number): string => {
  const amount = Math.round(Math.abs(value) * PERCENT);
  if (amount === 0) {
    return "C";
  }
  return `${value < 0 ? "L" : "R"}${amount}`;
};

const CENTER_TEXT = /^c(?:enter|entre)?$/iu;
const SIDE_PREFIX = /^[LR]/iu;

/** Reads "L30", "R15", "C" or a number from −100 to 100; the inverse of formatPan. */
export const parsePan = (text: string): number | null => {
  const trimmed = text.trim().replaceAll("−", "-");
  if (CENTER_TEXT.test(trimmed)) {
    return 0;
  }
  const side = SIDE_PREFIX.test(trimmed) ? trimmed[0]?.toUpperCase() : null;
  const digits = (side ? trimmed.slice(1) : trimmed).trim();
  const amount = Number(digits) / PERCENT;
  if (digits === "" || Number.isNaN(amount)) {
    return null;
  }
  return side === "L" ? -Math.abs(amount) : amount;
};

export const describePan = (value: number): string => {
  const amount = Math.round(Math.abs(value) * PERCENT);
  if (amount === 0) {
    return "Center";
  }
  return `${amount}% ${value < 0 ? "left" : "right"}`;
};

export const panControlVariants = tv({
  base: "group/pan-control relative flex w-full touch-none items-center select-none data-disabled:opacity-50",
  defaultVariants: { size: "default" },
  variants: {
    size: {
      default: "[--pan-thumb-size:0.875rem] [--pan-track-size:0.25rem]",
      lg: "[--pan-thumb-size:1rem] [--pan-track-size:0.375rem]",
      sm: "[--pan-thumb-size:0.75rem] [--pan-track-size:0.1875rem]",
    },
  },
});
