<script lang="ts">
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";
  import MicrophoneSlashIcon from "phosphor-svelte/lib/MicrophoneSlashIcon";

  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import * as LcdDisplay from "$lib/registry/ui/lcd-display/index.js";
  import * as LcdMeter from "$lib/registry/ui/lcd-meter/index.js";

  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(() => microphone.stream);
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-96 flex-col gap-4">
  <LcdDisplay.Root>
    <LcdMeter.Root aria-label="Microphone level" source={analyser.meter}>
      <LcdMeter.Channel>
        <LcdMeter.Label>Mic</LcdMeter.Label>
        <LcdMeter.Track>
          <LcdMeter.Bar />
          <LcdMeter.Hold />
        </LcdMeter.Track>
        <LcdMeter.Value />
      </LcdMeter.Channel>
      <LcdMeter.Scale />
      <LcdMeter.Clip />
    </LcdMeter.Root>
    <LcdDisplay.Status state={listening ? "idle" : "off"} />
  </LcdDisplay.Root>
  <Button
    class="self-start"
    onclick={listening ? microphone.stop : microphone.start}
    size="sm"
    variant="outline"
  >
    {#if listening}
      <MicrophoneSlashIcon data-icon="inline-start" />
    {:else}
      <MicrophoneIcon data-icon="inline-start" />
    {/if}
    {listening ? "Stop microphone" : "Use my microphone"}
  </Button>
</div>
