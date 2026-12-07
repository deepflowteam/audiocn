import Canvas from "./waveform-canvas.svelte";
import Cursor from "./waveform-cursor.svelte";
import Hover from "./waveform-hover.svelte";
import Marker from "./waveform-marker.svelte";
import Region from "./waveform-region.svelte";
import Root from "./waveform.svelte";

export type { WaveformContextValue, WaveformVariant } from "./context.js";
export type { WaveformProps } from "./waveform.svelte";
export type { WaveformHoverProps } from "./waveform-hover.svelte";
export type { WaveformMarkerProps } from "./waveform-marker.svelte";
export type {
  WaveformRegionProps,
  WaveformRegionValue,
} from "./waveform-region.svelte";

export {
  Canvas,
  Canvas as WaveformCanvas,
  Cursor,
  Cursor as WaveformCursor,
  Hover,
  Hover as WaveformHover,
  Marker,
  Marker as WaveformMarker,
  Region,
  Region as WaveformRegion,
  Root,
  Root as Waveform,
};
