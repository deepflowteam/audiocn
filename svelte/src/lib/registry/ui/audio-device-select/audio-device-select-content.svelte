<script lang="ts" module>
  import type { ComponentProps } from "svelte";

  import type { SelectContent } from "$lib/registry/ui/select/index.js";

  export type AudioDeviceSelectContentProps = ComponentProps<
    typeof SelectContent
  >;
</script>

<script lang="ts">
  import * as Select from "$lib/registry/ui/select/index.js";

  import AudioDeviceSelectItem from "./audio-device-select-item.svelte";
  import AudioDeviceSelectPermission from "./audio-device-select-permission.svelte";
  import { useAudioDeviceSelect } from "./context.js";

  let {
    ref = $bindable(null),
    children,
    ...restProps
  }: AudioDeviceSelectContentProps = $props();

  const context = useAudioDeviceSelect("AudioDeviceSelectContent");
  const needsPermission = $derived(context.permission !== "granted");
</script>

<Select.Content bind:ref data-slot="audio-device-select-content" {...restProps}>
  {#if children}
    {@render children()}
  {:else}
    <Select.Group>
      {#if needsPermission}
        <AudioDeviceSelectPermission />
      {/if}
      {#if context.loading}
        <Select.Item disabled value="__loading__">Finding devices…</Select.Item>
      {/if}
      {#each context.items as item (item.value)}
        {#if item.none || item.missing}
          <Select.Item
            disabled={item.missing}
            label={item.label}
            value={item.value}
          >
            {item.label}
          </Select.Item>
        {:else}
          <AudioDeviceSelectItem
            device={item.device}
            disabled={(item.device?.status ?? "available") !== "available"}
            value={item.value}
          />
        {/if}
      {/each}
      {#if !context.loading && context.items.length === 0 && !needsPermission}
        <p class="p-2 text-xs text-muted-foreground">No devices found.</p>
      {/if}
    </Select.Group>
  {/if}
</Select.Content>
