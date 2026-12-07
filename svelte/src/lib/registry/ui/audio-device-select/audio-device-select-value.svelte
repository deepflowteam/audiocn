<script lang="ts" module>
  import type { ComponentProps } from "svelte";

  import type { SelectValue } from "$lib/registry/ui/select/index.js";
  import type { WithoutChildren } from "$lib/utils.js";

  export type AudioDeviceSelectValueProps = WithoutChildren<
    ComponentProps<typeof SelectValue>
  > & {
    /** Shown with no selection. Default "Select a device". */
    placeholder?: string;
  };
</script>

<script lang="ts">
  import * as Select from "$lib/registry/ui/select/index.js";
  import { cn } from "$lib/utils.js";

  import { useAudioDeviceSelect } from "./context.js";

  let {
    placeholder = "Select a device",
    ref = $bindable(null),
    class: className,
    ...restProps
  }: AudioDeviceSelectValueProps = $props();

  const context = useAudioDeviceSelect("AudioDeviceSelectValue");
</script>

<!-- shadcn/ui's SelectValue adds `flex flex-1 text-left`; shadcn-svelte's adds none. -->
<Select.Value
  bind:ref
  class={cn("flex flex-1 truncate text-left", className)}
  data-slot="audio-device-select-value"
  {...restProps}
>
  {#if context.selected === null}
    <span class="text-muted-foreground">
      {context.loading ? "Finding devices…" : placeholder}
    </span>
  {:else}
    {context.items.find((item) => item.value === context.selected)?.label ??
      placeholder}
  {/if}
</Select.Value>
