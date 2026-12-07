<script lang="ts">
  import HeadphonesIcon from "phosphor-svelte/lib/HeadphonesIcon";

  import {
    MonitorToggle,
    MuteToggle,
    SoloToggle,
  } from "$lib/registry/ui/channel-toggle/index.js";

  let muted = $state(true);
  let solo = $state(false);
  let monitor = $state(false);
</script>

<div class="flex items-center gap-1.5">
  <MuteToggle onPressedChange={(next) => (muted = next)} pressed={muted}>
    M
  </MuteToggle>
  <SoloToggle onPressedChange={(next) => (solo = next)} pressed={solo}>
    S
  </SoloToggle>
  <MonitorToggle
    onPressedChange={(next) => (monitor = next)}
    pressed={monitor}
    size="icon"
  >
    <HeadphonesIcon />
  </MonitorToggle>
</div>
