<script lang="ts">
  import ChannelStrip from "$lib/registry/ui/channel-strip/channel-strip.svelte";
  import ChannelStripTitle from "$lib/registry/ui/channel-strip/channel-strip-title.svelte";

  import Mixer from "../mixer.svelte";
  import MixerChannels from "../mixer-channels.svelte";
  import MixerEmpty from "../mixer-empty.svelte";

  let { strips = [] }: { strips?: string[] } = $props();
</script>

<Mixer aria-label="Mixer" orientation="vertical">
  <MixerChannels>
    {#each strips as name (name)}
      <ChannelStrip>
        <ChannelStripTitle>{name}</ChannelStripTitle>
        <!-- Stands in for a Fader (not ported yet): a focusable slider. -->
        <input aria-label="{name} volume" data-slot="fader" type="range" />
      </ChannelStrip>
    {/each}
  </MixerChannels>
  <MixerEmpty>Nothing here</MixerEmpty>
</Mixer>
