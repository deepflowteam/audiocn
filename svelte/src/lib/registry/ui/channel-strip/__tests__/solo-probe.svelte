<script lang="ts">
  import { useChannelStrip } from "../context.js";

  const strip = useChannelStrip();
</script>

<span>{strip.solo ? "soloed" : "not soloed"}</span>
