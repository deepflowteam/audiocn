<script lang="ts">
  import * as LcdDisplay from "$lib/registry/ui/lcd-display/index.js";
</script>

<!-- Doto is a dot-matrix face, so the screen's own dot mask is turned off. -->
<LcdDisplay.Root
  class="w-full max-w-80 [--lcd-display-font:var(--font-doto)]"
  matrix={false}
>
  <LcdDisplay.Row>
    <LcdDisplay.Label>Model</LcdDisplay.Label>
    <LcdDisplay.Value>Opus 5.5</LcdDisplay.Value>
  </LcdDisplay.Row>
  <LcdDisplay.Separator />
  <LcdDisplay.Row>
    <LcdDisplay.Label>Effort</LcdDisplay.Label>
    <LcdDisplay.Value>High</LcdDisplay.Value>
  </LcdDisplay.Row>
  <LcdDisplay.Status state="busy" />
</LcdDisplay.Root>
