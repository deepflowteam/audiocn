<script lang="ts">
  import LcdDisplay from "../lcd-display.svelte";
  import Probe from "./probe.svelte";

  let { seen }: { seen: (string | null)[] } = $props();
</script>

<Probe {seen} />
<LcdDisplay matrix={false} size="lg">
  <Probe {seen} />
</LcdDisplay>
