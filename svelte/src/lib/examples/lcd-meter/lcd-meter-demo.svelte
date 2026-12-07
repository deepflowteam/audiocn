<script lang="ts">
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import * as LcdDisplay from "$lib/registry/ui/lcd-display/index.js";
  import { LcdMeter } from "$lib/registry/ui/lcd-meter/index.js";

  const INPUTS = [
    { kind: "music", label: "Line In", value: "line" },
    { kind: "speech", label: "USB Mic", value: "usb" },
    { kind: "tone", label: "Test Tone", value: "tone" },
  ] as const;

  let input = $state<string>("line");
  const kind = $derived(
    INPUTS.find((item) => item.value === input)?.kind ?? INPUTS[0].kind
  );
  const signal = useDemoSignal(() => ({ channels: 2, kind, seed: 3 }));
</script>

<LcdDisplay.Root class="w-full max-w-96">
  <LcdDisplay.Row>
    <LcdDisplay.Label>Input</LcdDisplay.Label>
    <LcdDisplay.Select
      items={INPUTS}
      onValueChange={(next) => {
        input = next || input;
      }}
      value={input}
    >
      <LcdDisplay.SelectTrigger />
      <LcdDisplay.SelectContent>
        {#each INPUTS as item (item.value)}
          <LcdDisplay.SelectItem value={item.value}>
            {item.label}
          </LcdDisplay.SelectItem>
        {/each}
      </LcdDisplay.SelectContent>
    </LcdDisplay.Select>
  </LcdDisplay.Row>
  <LcdDisplay.Separator />
  <LcdMeter aria-label="Input level" source={signal.meter} />
  <LcdDisplay.Status />
</LcdDisplay.Root>
