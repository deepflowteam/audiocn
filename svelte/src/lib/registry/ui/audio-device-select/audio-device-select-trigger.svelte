<script lang="ts" module>
  import type { ComponentProps } from "svelte";

  import type { SelectTrigger } from "$lib/registry/ui/select/index.js";

  export type AudioDeviceSelectTriggerProps = ComponentProps<
    typeof SelectTrigger
  >;
</script>

<script lang="ts">
  import * as Select from "$lib/registry/ui/select/index.js";
  import { cn } from "$lib/utils.js";

  import { useAudioDeviceSelect } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AudioDeviceSelectTriggerProps = $props();

  const context = useAudioDeviceSelect("AudioDeviceSelectTrigger");
</script>

<Select.Trigger
  bind:ref
  class={cn("w-full min-w-0", className)}
  data-loading={context.loading ? "" : undefined}
  data-missing={context.missing ? "" : undefined}
  data-permission={context.permission}
  data-slot="audio-device-select-trigger"
  {...restProps}
/>
