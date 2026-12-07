<script lang="ts">
  import DialProvider from "../dial-provider.svelte";
  import KnobCap from "../knob-cap.svelte";

  /** A dial of its own, outside any Knob, that keeps the cap's radius in state. */
  let geometry = $state<{ radius: number | null }>({ radius: null });
</script>

<svg data-cap-radius={geometry.radius ?? undefined}>
  <DialProvider
    angle={0}
    onCapRadiusChange={(radius) => (geometry = { radius })}
  >
    <KnobCap />
  </DialProvider>
</svg>
