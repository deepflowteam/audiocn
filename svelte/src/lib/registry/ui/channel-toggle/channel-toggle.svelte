<script lang="ts" module>
  import type { Toggle as TogglePrimitive } from "bits-ui";

  import type { ChannelToggleVariants } from "./variants.js";

  export type ChannelToggleProps = Omit<
    TogglePrimitive.RootProps,
    "pressed" | "onPressedChange"
  > &
    ChannelToggleVariants & {
      /** Controlled pressed state. */
      pressed?: boolean;
      /** Pressed state on mount, when uncontrolled. Default false. */
      defaultPressed?: boolean;
      onPressedChange?: (pressed: boolean) => void;
    };
</script>

<script lang="ts">
  import { Toggle } from "bits-ui";
  import { untrack } from "svelte";

  import { useAudioConfig } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { cn } from "$lib/utils.js";

  import { channelToggleVariants } from "./variants.js";

  let {
    pressed: pressedProp,
    defaultPressed = false,
    onPressedChange,
    tone = "neutral",
    variant = "default",
    size = "default",
    disabled,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: ChannelToggleProps = $props();

  const config = useAudioConfig();
  let uncontrolled = $state(untrack(() => defaultPressed));
  const pressed = $derived(pressedProp ?? uncontrolled);

  const setPressed = (next: boolean) => {
    if (pressedProp === undefined) {
      uncontrolled = next;
    }
    onPressedChange?.(next);
  };
</script>

<!-- `data-pressed` is Base UI's pressed state, which the tone classes style. -->
<Toggle.Root
  bind:ref
  bind:pressed={() => pressed, setPressed}
  class={cn(channelToggleVariants({ size, tone, variant }), className)}
  data-pressed={pressed ? "" : undefined}
  data-slot="channel-toggle"
  data-tone={tone}
  disabled={disabled ?? config.disabled}
  {...restProps}
/>
