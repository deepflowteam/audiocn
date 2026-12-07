<script lang="ts">
  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useDemoSignal } from "$lib/registry/hooks/use-demo-signal.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";

  import LevelRow from "./__parts__/level-row.svelte";

  const demo = useDemoSignal(() => ({ kind: "speech" }));
  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(() => microphone.stream);
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-xl flex-col gap-4">
  <LevelRow label="Demo signal" source={demo.meter} />
  <LevelRow label="Microphone" source={analyser.meter} />
  <div class="flex flex-wrap items-center gap-3">
    <Button
      onclick={listening ? microphone.stop : microphone.start}
      size="sm"
      variant="outline"
    >
      {listening ? "Stop microphone" : "Use my microphone"}
    </Button>
    <span class="text-xs text-muted-foreground">
      Microphone: {microphone.status}
    </span>
  </div>
</div>
