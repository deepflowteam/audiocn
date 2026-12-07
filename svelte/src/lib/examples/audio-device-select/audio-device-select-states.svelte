<script lang="ts">
  import { AudioDeviceSelect } from "$lib/registry/ui/audio-device-select/index.js";
  import type { AudioDevice } from "$lib/registry/ui/audio-device-select/index.js";

  const devices: AudioDevice[] = [
    { id: "default", isDefault: true, label: "MacBook Pro Microphone" },
    { description: "USB", id: "usb", label: "Shure MV7+" },
    {
      description: "In use by another app",
      id: "busy",
      label: "Elgato Wave:3",
      status: "unavailable",
    },
  ];
</script>

<div class="grid w-full max-w-sm gap-4">
  <AudioDeviceSelect defaultValue="usb" {devices} />
  <AudioDeviceSelect allowNone {devices} noneLabel="No microphone" />
  <AudioDeviceSelect defaultValue="rode" {devices} />
  <AudioDeviceSelect devices={[]} loading />
</div>
