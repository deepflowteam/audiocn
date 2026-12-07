<script lang="ts" module>
  import type { ClipIndicatorProps } from "$lib/registry/ui/clip-indicator/index.js";

  export type LevelMeterClipProps = Omit<ClipIndicatorProps, "source">;
</script>

<script lang="ts">
  import { ClipIndicator } from "$lib/registry/ui/clip-indicator/index.js";

  import { useLevelMeter } from "./context.js";

  let { ref = $bindable(null), ...restProps }: LevelMeterClipProps = $props();

  const meter = useLevelMeter("LevelMeterClip");
</script>

<ClipIndicator bind:ref source={meter.frames} {...restProps} />
