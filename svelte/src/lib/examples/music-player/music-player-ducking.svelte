<script lang="ts">
  import MusicPlayer from "$lib/registry/blocks/music-player/music-player.svelte";
  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";

  import { useDemoTracks } from "../_shared/use-demo-audio.svelte.js";

  const tracks = useDemoTracks();
  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(() => microphone.stream);
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-md flex-col gap-3">
  <Button
    class="self-start"
    onclick={listening ? microphone.stop : microphone.start}
    size="sm"
    variant="outline"
  >
    {listening ? "Stop microphone" : "Use my microphone to duck"}
  </Button>
  {#if tracks.length > 0}
    <MusicPlayer duckingSource={analyser.meter} {tracks} />
  {/if}
</div>
