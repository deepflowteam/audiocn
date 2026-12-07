<script lang="ts">
  import KnobDial from "../knob-dial.svelte";
  import KnobLabel from "../knob-label.svelte";
  import Knob from "../knob.svelte";
</script>

<Knob defaultValue={50}>
  <KnobDial />
  <KnobLabel>Quiet</KnobLabel>
</Knob>
<Knob clickSound defaultValue={59}>
  <KnobDial />
  <KnobLabel>Volume</KnobLabel>
</Knob>
