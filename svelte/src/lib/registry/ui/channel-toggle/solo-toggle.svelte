<script lang="ts">
  import ChannelToggle from "./channel-toggle.svelte";
  import type { ChannelToggleProps } from "./channel-toggle.svelte";

  let {
    ref = $bindable(null),
    ...restProps
  }: Omit<ChannelToggleProps, "tone"> = $props();
</script>

<ChannelToggle
  bind:ref
  aria-label="Solo"
  data-slot="solo-toggle"
  tone="solo"
  {...restProps}
/>
