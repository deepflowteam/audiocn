<script lang="ts">
  import Soundboard from "$lib/registry/blocks/soundboard/soundboard.svelte";

  import { useDemoSounds } from "../_shared/use-demo-audio.svelte.js";

  const sounds = useDemoSounds();
</script>

{#if sounds.length === 0}
  <p class="text-sm text-muted-foreground">Preparing sounds…</p>
{:else}
  <Soundboard class="w-full max-w-2xl" defaultSounds={sounds} />
{/if}
