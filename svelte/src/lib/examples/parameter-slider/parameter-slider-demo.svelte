<script lang="ts">
  import * as ParameterSlider from "$lib/registry/ui/parameter-slider/index.js";

  let offsetMs = $state(0);
</script>

<ParameterSlider.Root
  class="max-w-sm"
  largeStep={50}
  max={1000}
  min={-1000}
  onValueChange={(next) => {
    offsetMs = next;
  }}
  origin={0}
  step={5}
  unit="ms"
  value={offsetMs}
>
  <ParameterSlider.Header>
    <ParameterSlider.Label>Sync offset</ParameterSlider.Label>
    <ParameterSlider.Reset />
    <ParameterSlider.Input />
  </ParameterSlider.Header>
  <ParameterSlider.Control />
  <ParameterSlider.Description>
    Delays the microphone to line up with your camera.
  </ParameterSlider.Description>
</ParameterSlider.Root>
