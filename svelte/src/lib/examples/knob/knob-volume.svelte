<script lang="ts">
  import * as Knob from "$lib/registry/ui/knob/index.js";
</script>

<Knob.Root class="[--knob-size:14rem]" clickSound defaultValue={33}>
  <Knob.Dial>
    <Knob.Scale labelEvery={10} majorEvery={5} ticks={100} />
    <Knob.Cap />
  </Knob.Dial>
  <Knob.Label class="sr-only">Volume</Knob.Label>
</Knob.Root>
