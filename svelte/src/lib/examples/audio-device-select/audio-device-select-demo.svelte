<script lang="ts">
  import { useAudioAnalyser } from "$lib/registry/hooks/use-audio-analyser.svelte.js";
  import { useAudioDevices } from "$lib/registry/hooks/use-audio-devices.svelte.js";
  import { useMicrophone } from "$lib/registry/hooks/use-microphone.svelte.js";
  import * as AudioDeviceSelect from "$lib/registry/ui/audio-device-select/index.js";
  import { LiveWaveform } from "$lib/registry/ui/live-waveform/index.js";

  const audioDevices = useAudioDevices();
  let deviceId = $state<string | null>(null);
  const microphone = useMicrophone(() => ({
    deviceId,
    enabled: deviceId !== null,
  }));
  const analyser = useAudioAnalyser(
    () => microphone.stream,
    () => ({ historySize: 120 })
  );
</script>

<div class="flex w-full max-w-sm flex-col gap-2">
  <AudioDeviceSelect.Root
    devices={audioDevices.devices}
    loading={audioDevices.isLoading}
    onRequestPermission={audioDevices.requestPermission}
    onValueChange={(id) => {
      deviceId = id;
    }}
    permission={audioDevices.permission === "unsupported"
      ? "denied"
      : audioDevices.permission}
    value={deviceId}
  >
    <AudioDeviceSelect.Trigger>
      <AudioDeviceSelect.Value placeholder="Select a microphone" />
    </AudioDeviceSelect.Trigger>
    <AudioDeviceSelect.Content />
  </AudioDeviceSelect.Root>
  <AudioDeviceSelect.Preview>
    <LiveWaveform
      active={microphone.status === "active"}
      aria-label="Microphone preview"
      barWidth={2}
      class="h-8"
      mode="scrolling"
      source={analyser.visual}
    />
  </AudioDeviceSelect.Preview>
</div>
