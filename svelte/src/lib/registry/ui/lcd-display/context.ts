import { createContext } from "svelte";
import { tv } from "tailwind-variants";

export type LcdDisplayVariant = "primary" | "amber" | "green" | "cyan" | "red";
export type LcdDisplaySize = "sm" | "default" | "lg";
export type LcdDisplayAppearance = "auto" | "light" | "dark";

/**
 * A backlit screen: pale glass tinted by the ink, with dark pixels and no
 * glow, like a calculator or a pager.
 */
const LIGHT_SCREEN =
  "[--lcd-display-bezel-edge:oklch(0.85_0.004_250)] [--lcd-display-bezel-ring:rgb(0_0_0/0.14)] [--lcd-display-bezel-shadow:inset_0_1px_0_rgb(255_255_255/0.8),0_1px_3px_rgb(0_0_0/0.18)] [--lcd-display-bezel:oklch(0.95_0.003_250)] [--lcd-display-glass:oklch(from_var(--lcd-display-ink)_0.93_calc(c*0.35)_h)] [--lcd-display-glow:color-mix(in_oklab,var(--lcd-display-lit)_22%,transparent)] [--lcd-display-lit:color-mix(in_oklab,var(--lcd-display-ink),black_62%)] [--lcd-display-recess:inset_0_1px_4px_rgb(0_0_0/0.28),inset_0_0_0_1px_rgb(0_0_0/0.2)] [--lcd-display-scanline:rgb(0_0_0/0.04)] [--lcd-display-sheen:rgb(255_255_255/0.35)]";

/** An unlit dark glass where the ink itself glows. */
const DARK_SCREEN =
  "[--lcd-display-bezel-edge:oklch(0.24_0.004_250)] [--lcd-display-bezel-ring:rgb(0_0_0/0.7)] [--lcd-display-bezel-shadow:inset_0_1px_0_rgb(255_255_255/0.06),0_2px_6px_rgb(0_0_0/0.5)] [--lcd-display-bezel:oklch(0.33_0.004_250)] [--lcd-display-glass:oklch(0.15_0.004_200)] [--lcd-display-glow:color-mix(in_oklab,var(--lcd-display-lit)_60%,transparent)] [--lcd-display-lit:var(--lcd-display-ink)] [--lcd-display-recess:inset_0_2px_10px_rgb(0_0_0/0.9),inset_0_0_0_1px_rgb(0_0_0/0.8)] [--lcd-display-scanline:rgb(0_0_0/0.22)] [--lcd-display-sheen:rgb(255_255_255/0.05)]";

/** The dark screen under the site's `.dark` class, written out for Tailwind. */
const DARK_SCREEN_IN_DARK_THEME =
  "dark:[--lcd-display-bezel-edge:oklch(0.24_0.004_250)] dark:[--lcd-display-bezel-ring:rgb(0_0_0/0.7)] dark:[--lcd-display-bezel-shadow:inset_0_1px_0_rgb(255_255_255/0.06),0_2px_6px_rgb(0_0_0/0.5)] dark:[--lcd-display-bezel:oklch(0.33_0.004_250)] dark:[--lcd-display-glass:oklch(0.15_0.004_200)] dark:[--lcd-display-glow:color-mix(in_oklab,var(--lcd-display-lit)_60%,transparent)] dark:[--lcd-display-lit:var(--lcd-display-ink)] dark:[--lcd-display-recess:inset_0_2px_10px_rgb(0_0_0/0.9),inset_0_0_0_1px_rgb(0_0_0/0.8)] dark:[--lcd-display-scanline:rgb(0_0_0/0.22)] dark:[--lcd-display-sheen:rgb(255_255_255/0.05)]";

/**
 * The hardware colours, the ink and the dot grid. The lit, dim and unlit
 * pixels are mixed from `--lcd-display-ink`, so a custom colour needs only
 * that one variable, in both appearances.
 */
export const lcdDisplayVariants = tv({
  base: "[--lcd-display-font:var(--font-mono)] [--lcd-display-ink-dim:color-mix(in_oklab,var(--lcd-display-lit)_40%,transparent)] [--lcd-display-ink-unlit:color-mix(in_oklab,var(--lcd-display-lit)_7%,transparent)] [--lcd-display-pitch:2px]",
  defaultVariants: {
    appearance: "auto",
    size: "default",
    variant: "primary",
  },
  variants: {
    appearance: {
      auto: `${LIGHT_SCREEN} ${DARK_SCREEN_IN_DARK_THEME}`,
      dark: DARK_SCREEN,
      light: LIGHT_SCREEN,
    },
    size: {
      default: "text-lg",
      lg: "text-2xl",
      sm: "text-sm",
    },
    variant: {
      amber: "[--lcd-display-ink:oklch(0.76_0.13_52)]",
      cyan: "[--lcd-display-ink:oklch(0.84_0.12_205)]",
      green: "[--lcd-display-ink:oklch(0.85_0.19_142)]",
      primary: "[--lcd-display-ink:var(--primary)]",
      red: "[--lcd-display-ink:oklch(0.68_0.2_27)]",
    },
  },
});

export interface LcdDisplayContextValue {
  /** The display itself, whose variables the portalled popup copies. */
  readonly rootRef: { readonly current: HTMLDivElement | null } | null;
  readonly appearance: LcdDisplayAppearance;
  readonly variant: LcdDisplayVariant;
  readonly size: LcdDisplaySize;
  readonly matrix: boolean;
  readonly scanlines: boolean;
}

/** What a select outside a display falls back to. */
export const DEFAULT_CONTEXT: LcdDisplayContextValue = {
  appearance: "auto",
  matrix: true,
  rootRef: null,
  scanlines: true,
  size: "default",
  variant: "primary",
};

const [getLcdDisplay, setLcdDisplay] = createContext<LcdDisplayContextValue>();

export { setLcdDisplay };

/**
 * The surrounding display's settings, or null outside one. For parts built
 * to sit on its screen, like `LcdMeter`.
 */
export const useLcdDisplay = (): LcdDisplayContextValue | null => {
  try {
    return getLcdDisplay();
  } catch {
    return null;
  }
};

export interface LcdDisplayRowContextValue {
  readonly labelId: string;
  setCustomLabelId: (id: string | undefined) => void;
}

const [getRow, setLcdDisplayRow] = createContext<LcdDisplayRowContextValue>();

export { setLcdDisplayRow };

/** The row a label or a select trigger sits in, or null outside one. */
export const useLcdDisplayRow = (): LcdDisplayRowContextValue | null => {
  try {
    return getRow();
  } catch {
    return null;
  }
};

/**
 * The variables a caller may set on the display. The popup is portalled out
 * of it, so it copies them instead of inheriting them.
 */
export const SHARED_VARIABLES = [
  "--lcd-display-bezel",
  "--lcd-display-bezel-edge",
  "--lcd-display-font",
  "--lcd-display-glass",
  "--lcd-display-glow",
  "--lcd-display-ink",
  "--lcd-display-ink-dim",
  "--lcd-display-ink-unlit",
  "--lcd-display-lit",
  "--lcd-display-pitch",
] as const;

/**
 * Dims a part for a moment when its text changes, like segments redrawing.
 * Watches the DOM rather than state, so it also catches text that a child
 * updates on its own, like a select's value. Returns its cleanup.
 */
export const watchChangeFlicker = (element: HTMLElement) => {
  let text = element.textContent;
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (element.textContent === text) {
      return;
    }
    text = element.textContent;
    cancelAnimationFrame(frame);
    element.dataset.changed = "";
    // Two frames: one to paint dimmed, one to start the fade back.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        delete element.dataset.changed;
      });
    });
  });
  observer.observe(element, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    delete element.dataset.changed;
  };
};

export const FLICKER =
  "transition-opacity duration-150 data-changed:opacity-35 data-changed:duration-0 motion-reduce:transition-none motion-reduce:data-changed:opacity-100";
