<script lang="ts">
  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import { ElectricWaveform } from "$lib/registry/ui/electric-waveform/index.js";

  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(() => microphone.stream);
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-lg flex-col gap-4">
  <ElectricWaveform
    aria-label="Microphone"
    class="h-28 text-primary"
    mode="scope"
    source={analyser.visual}
  />
  <Button
    class="self-start"
    onclick={listening ? microphone.stop : microphone.start}
    size="sm"
    variant="outline"
  >
    {listening ? "Stop microphone" : "Use my microphone"}
  </Button>
</div>
