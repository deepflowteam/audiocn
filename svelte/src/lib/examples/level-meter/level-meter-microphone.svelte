<script lang="ts">
  import MicrophoneIcon from "phosphor-svelte/lib/MicrophoneIcon";
  import MicrophoneSlashIcon from "phosphor-svelte/lib/MicrophoneSlashIcon";

  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import * as LevelMeter from "$lib/registry/ui/level-meter/index.js";

  const microphone = useMicrophone();
  const analyser = useAudioAnalyser(() => microphone.stream);
  const listening = $derived(microphone.status === "active");
</script>

<div class="flex w-full max-w-md flex-col gap-4">
  <LevelMeter.Root aria-label="Microphone level" source={analyser.meter}>
    <LevelMeter.Channels>
      <LevelMeter.Channel>
        <LevelMeter.Track>
          <LevelMeter.Bar />
          <LevelMeter.Hold />
        </LevelMeter.Track>
      </LevelMeter.Channel>
    </LevelMeter.Channels>
    <LevelMeter.Value />
    <LevelMeter.Clip />
  </LevelMeter.Root>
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
