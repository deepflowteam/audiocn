<script lang="ts">
  import SpeakerHighIcon from "phosphor-svelte/lib/SpeakerHighIcon";
  import SpeakerXIcon from "phosphor-svelte/lib/SpeakerXIcon";

  import { Button } from "$lib/registry/ui/button/index.js";
  import * as Popover from "$lib/registry/ui/popover/index.js";
  import * as VolumeControl from "$lib/registry/ui/volume-control/index.js";

  let volume = $state(0.8);
  let muted = $state(false);
</script>

<Popover.Root>
  <Popover.Trigger>
    {#snippet child({ props })}
      <Button aria-label="Volume" size="icon" variant="outline" {...props}>
        {#if muted || volume === 0}
          <SpeakerXIcon />
        {:else}
          <SpeakerHighIcon />
        {/if}
      </Button>
    {/snippet}
  </Popover.Trigger>
  <Popover.Content class="w-auto" side="top">
    <VolumeControl.Root
      {muted}
      onMutedChange={(next) => (muted = next)}
      onValueChange={(next) => (volume = next)}
      orientation="vertical"
      value={volume}
    >
      <VolumeControl.Mute>
        {#if muted}
          <SpeakerXIcon />
        {:else}
          <SpeakerHighIcon />
        {/if}
      </VolumeControl.Mute>
      <VolumeControl.Slider />
    </VolumeControl.Root>
  </Popover.Content>
</Popover.Root>
