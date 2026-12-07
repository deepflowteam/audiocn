<script lang="ts">
  import LcdDisplay from "../lcd-display.svelte";
  import LcdDisplayLabel from "../lcd-display-label.svelte";
  import LcdDisplayRow from "../lcd-display-row.svelte";
  import LcdDisplaySeparator from "../lcd-display-separator.svelte";
  import LcdDisplayStatus from "../lcd-display-status.svelte";
  import LcdDisplayValue from "../lcd-display-value.svelte";
</script>

<LcdDisplay class="text-2xl">
  <LcdDisplayRow class="py-1">
    <LcdDisplayLabel class="opacity-80">Tempo</LcdDisplayLabel>
    <LcdDisplayValue class="text-white">128</LcdDisplayValue>
  </LcdDisplayRow>
  <LcdDisplaySeparator />
  <LcdDisplayStatus />
</LcdDisplay>
