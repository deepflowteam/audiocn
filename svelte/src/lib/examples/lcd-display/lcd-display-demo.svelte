<script lang="ts">
  import * as LcdDisplay from "$lib/registry/ui/lcd-display/index.js";

  const MODELS = [
    { label: "Opus 5.5", value: "opus" },
    { label: "Sonnet 5.5", value: "sonnet" },
    { label: "Haiku 5.5", value: "haiku" },
  ];

  const EFFORTS = [
    { label: "Low", value: "low" },
    { label: "Med", value: "med" },
    { label: "High", value: "high" },
    { label: "Ultra", value: "ultra" },
  ];

  let model = $state("opus");
  let effort = $state("high");
</script>

<LcdDisplay.Root class="w-full max-w-80">
  <LcdDisplay.Row>
    <LcdDisplay.Label>Model</LcdDisplay.Label>
    <LcdDisplay.Select
      items={MODELS}
      onValueChange={(next) => {
        model = next || model;
      }}
      value={model}
    >
      <LcdDisplay.SelectTrigger />
      <LcdDisplay.SelectContent>
        {#each MODELS as item (item.value)}
          <LcdDisplay.SelectItem value={item.value}>
            {item.label}
          </LcdDisplay.SelectItem>
        {/each}
      </LcdDisplay.SelectContent>
    </LcdDisplay.Select>
  </LcdDisplay.Row>
  <LcdDisplay.Separator />
  <LcdDisplay.Row>
    <LcdDisplay.Label>Effort</LcdDisplay.Label>
    <LcdDisplay.Select
      items={EFFORTS}
      onValueChange={(next) => {
        effort = next || effort;
      }}
      value={effort}
    >
      <LcdDisplay.SelectTrigger />
      <LcdDisplay.SelectContent>
        {#each EFFORTS as item (item.value)}
          <LcdDisplay.SelectItem value={item.value}>
            {item.label}
          </LcdDisplay.SelectItem>
        {/each}
      </LcdDisplay.SelectContent>
    </LcdDisplay.Select>
  </LcdDisplay.Row>
  <LcdDisplay.Status />
</LcdDisplay.Root>
