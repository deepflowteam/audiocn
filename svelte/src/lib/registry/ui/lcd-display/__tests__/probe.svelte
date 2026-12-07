<script lang="ts">
  import { useLcdDisplay } from "../context.js";

  let { seen }: { seen: (string | null)[] } = $props();

  const display = useLcdDisplay();

  $effect.pre(() => {
    seen.push(display ? `${display.size} ${display.matrix}` : null);
  });
</script>
