import Grid from "./sound-pad-grid.svelte";
import Icon from "./sound-pad-icon.svelte";
import Label from "./sound-pad-label.svelte";
import Progress from "./sound-pad-progress.svelte";
import Shortcut from "./sound-pad-shortcut.svelte";
import Root from "./sound-pad.svelte";

export { soundPadVariants } from "./context.js";
export type { SoundPadMode, SoundPadSize, SoundPadVariant } from "./context.js";
export type { SoundPadProps } from "./sound-pad.svelte";
export type { SoundPadGridProps } from "./sound-pad-grid.svelte";
export type { SoundPadProgressProps } from "./sound-pad-progress.svelte";
export type { SoundPadShortcutProps } from "./sound-pad-shortcut.svelte";

export {
  Grid,
  Grid as SoundPadGrid,
  Icon,
  Icon as SoundPadIcon,
  Label,
  Label as SoundPadLabel,
  Progress,
  Progress as SoundPadProgress,
  Root,
  Root as SoundPad,
  Shortcut,
  Shortcut as SoundPadShortcut,
};
