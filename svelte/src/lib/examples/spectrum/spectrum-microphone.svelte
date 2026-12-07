<script lang="ts">
  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import { Spectrum } from "$lib/registry/ui/spectrum/index.js";

  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(
    () => microphone.stream,
    () => ({ bands: 64, fftSize: 4096 })
  );
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-lg flex-col gap-4">
  <Spectrum peakHold source={analyser.visual} />
  <Button
    class="self-start"
    onclick={listening ? microphone.stop : microphone.start}
    size="sm"
    variant="outline"
  >
    {listening ? "Stop microphone" : "Use my microphone"}
  </Button>
</div>
