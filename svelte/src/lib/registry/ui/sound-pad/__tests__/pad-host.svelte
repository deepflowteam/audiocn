<script lang="ts">
  import SoundPad from "../sound-pad.svelte";
  import type { SoundPadProps } from "../sound-pad.svelte";

  let { label, ...props }: SoundPadProps & { label: string } = $props();
</script>

<SoundPad {...props}>{label}</SoundPad>
