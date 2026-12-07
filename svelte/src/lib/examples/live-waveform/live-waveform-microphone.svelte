<script lang="ts">
  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import { LiveWaveform } from "$lib/registry/ui/live-waveform/index.js";

  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(
    () => microphone.stream,
    () => ({ historySize: 120 })
  );
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-md flex-col gap-4">
  <LiveWaveform
    active={listening}
    aria-label="Microphone waveform"
    class="h-20"
    mode="scrolling"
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
