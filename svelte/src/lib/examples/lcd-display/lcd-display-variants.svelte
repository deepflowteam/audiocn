<script lang="ts">
  import * as LcdDisplay from "$lib/registry/ui/lcd-display/index.js";

  const READINGS = [
    { label: "Tempo", value: "128.0", variant: "amber" },
    { label: "Input", value: "-12 dB", variant: "green" },
    { label: "Sync", value: "MIDI", variant: "cyan" },
    { label: "Rec", value: "00:42", variant: "red" },
  ] as const;
</script>

<div class="grid w-full max-w-xl gap-4 sm:grid-cols-2">
  {#each READINGS as reading (reading.variant)}
    <LcdDisplay.Root variant={reading.variant}>
      <LcdDisplay.Row>
        <LcdDisplay.Label>{reading.label}</LcdDisplay.Label>
        <LcdDisplay.Value>{reading.value}</LcdDisplay.Value>
      </LcdDisplay.Row>
    </LcdDisplay.Root>
  {/each}
</div>
