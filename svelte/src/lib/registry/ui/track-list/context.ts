import { createContext } from "svelte";
import { tv } from "tailwind-variants";
import type { VariantProps } from "tailwind-variants";

export const ITEM_SELECTOR =
  "[data-slot='track-list-item']:not([data-disabled])";

export interface TrackListItemContextValue {
  readonly active: boolean;
  readonly playing: boolean;
}

const NO_ITEM: TrackListItemContextValue = { active: false, playing: false };

const [getTrackListItem, setTrackListItem] =
  createContext<TrackListItemContextValue>();

export { setTrackListItem };

/** The surrounding item's state, or inactive outside one. */
export const useTrackListItem = (): TrackListItemContextValue => {
  try {
    return getTrackListItem();
  } catch {
    return NO_ITEM;
  }
};

export const trackListVariants = tv({
  base: "group/track-list flex w-full flex-col",
  defaultVariants: { size: "default", variant: "default" },
  variants: {
    size: {
      default: "gap-0.5 [--track-row-height:3rem]",
      lg: "gap-1 [--track-row-height:3.5rem]",
      sm: "gap-0 [--track-row-height:2.25rem]",
    },
    variant: {
      default: "",
      outline: "rounded-xl border p-1",
    },
  },
});

export type TrackListSize = NonNullable<
  VariantProps<typeof trackListVariants>["size"]
>;
export type TrackListVariant = NonNullable<
  VariantProps<typeof trackListVariants>["variant"]
>;

export const moveFocus = (
  event: KeyboardEvent & { currentTarget: HTMLElement }
): void => {
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(ITEM_SELECTOR),
  ];
  const current = (event.target as HTMLElement).closest<HTMLElement>(
    ITEM_SELECTOR
  );
  if (!current || current !== event.target) {
    return;
  }
  const index = items.indexOf(current);
  const targets: Record<string, number> = {
    ArrowDown: index + 1,
    ArrowUp: index - 1,
    End: items.length - 1,
    Home: 0,
  };
  const targetIndex = targets[event.key];
  const next = targetIndex === undefined ? undefined : items[targetIndex];
  if (next) {
    event.preventDefault();
    next.focus();
  }
};
