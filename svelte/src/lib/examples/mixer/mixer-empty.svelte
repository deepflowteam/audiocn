<script lang="ts">
  import * as Mixer from "$lib/registry/ui/mixer/index.js";
</script>

<Mixer.Root class="w-full max-w-md">
  <Mixer.Header>
    <Mixer.Title>Audio mixer</Mixer.Title>
  </Mixer.Header>
  <Mixer.Channels />
  <Mixer.Empty>
    No audio sources yet. Add a microphone to get started.
  </Mixer.Empty>
</Mixer.Root>
