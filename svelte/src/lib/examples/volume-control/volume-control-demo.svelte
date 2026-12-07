<script lang="ts">
  import SpeakerHighIcon from "phosphor-svelte/lib/SpeakerHighIcon";
  import SpeakerLowIcon from "phosphor-svelte/lib/SpeakerLowIcon";
  import SpeakerNoneIcon from "phosphor-svelte/lib/SpeakerNoneIcon";
  import SpeakerXIcon from "phosphor-svelte/lib/SpeakerXIcon";

  import * as VolumeControl from "$lib/registry/ui/volume-control/index.js";
</script>

<VolumeControl.Root class="w-full max-w-xs" defaultValue={0.6}>
  <VolumeControl.Mute class="group/mute">
    <SpeakerXIcon class="hidden group-data-[level=muted]/mute:block" />
    <SpeakerNoneIcon class="hidden group-data-[level=low]/mute:block" />
    <SpeakerLowIcon class="hidden group-data-[level=medium]/mute:block" />
    <SpeakerHighIcon class="hidden group-data-[level=high]/mute:block" />
  </VolumeControl.Mute>
  <VolumeControl.Slider />
  <VolumeControl.Value />
</VolumeControl.Root>
