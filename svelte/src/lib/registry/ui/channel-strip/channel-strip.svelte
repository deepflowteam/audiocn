<script lang="ts" module>
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import type { Orientation } from "$lib/registry/lib/audio/types.js";
  import type { WithElementRef } from "$lib/utils.js";

  import type { ChannelStripVariant } from "./context.js";

  export interface ChannelStripProps extends WithElementRef<
    HTMLAttributes<HTMLElement>
  > {
    /** Horizontal is a row; vertical is a console strip. Inherited from a mixer. */
    orientation?: Orientation;
    variant?: ChannelStripVariant;
    size?: AudioSize;
    muted?: boolean;
    solo?: boolean;
    /** Silenced by another channel's solo. */
    dimmed?: boolean;
    selected?: boolean;
    /** Disables every control inside. */
    disabled?: boolean;
    /** A CSS colour for the channel's colour tag. */
    accent?: string;
    /**
     * Render your own element instead of the `<div>`: spread `props` on it and
     * render `content` (the strip's layout and children) inside it. The
     * counterpart of React's `render` prop.
     */
    child?: Snippet<[{ props: Record<string, unknown>; content: Snippet }]>;
  }
</script>

<script lang="ts">
  import { createAttachmentKey } from "svelte/attachments";

  import {
    setAudioConfig,
    useAudioConfig,
  } from "$lib/registry/hooks/use-audio-config.svelte.js";
  import { cn } from "$lib/utils.js";

  import {
    channelStripLayoutVariants,
    channelStripVariants,
    setChannelStrip,
  } from "./context.js";

  let {
    orientation: orientationProp,
    variant = "default",
    size: sizeProp,
    muted = false,
    solo = false,
    dimmed = false,
    selected = false,
    disabled: disabledProp,
    accent,
    ref = $bindable(null),
    child,
    class: className,
    style,
    children,
    ...restProps
  }: ChannelStripProps = $props();

  // Read the parent's config before this strip provides its own.
  const config = useAudioConfig();
  const orientation = $derived(
    orientationProp ?? config.orientation ?? "horizontal"
  );
  const size = $derived(sizeProp ?? config.size ?? "default");
  const disabled = $derived(disabledProp ?? config.disabled ?? false);
  const titleId = $props.id();

  setAudioConfig(() => ({
    dimmed: muted || dimmed,
    disabled,
    orientation,
    size,
  }));

  setChannelStrip({
    get dimmed() {
      return dimmed;
    },
    get muted() {
      return muted;
    },
    get orientation() {
      return orientation;
    },
    get solo() {
      return solo;
    },
    titleId,
  });

  /**
   * Mirrors a clipping meter anywhere inside onto the strip. An attachment,
   * so it also reaches an element rendered through `child`.
   */
  const observeClipping = (root: HTMLElement) => {
    ref = root;
    if (typeof MutationObserver === "undefined") {
      return () => {
        ref = null;
      };
    }
    const update = () => {
      const clipping =
        root.querySelector("[data-slot='level-meter'][data-clipping]") !== null;
      root.toggleAttribute("data-clipping", clipping);
    };
    const observer = new MutationObserver(update);
    // childList too: a meter removed mid-clip must clear the strip.
    observer.observe(root, {
      attributeFilter: ["data-clipping"],
      attributes: true,
      childList: true,
      subtree: true,
    });
    update();
    return () => {
      observer.disconnect();
      ref = null;
    };
  };

  const accentClass = $derived.by(() => {
    if (!accent) {
      return false;
    }
    return orientation === "horizontal"
      ? "before:absolute before:inset-y-3 before:left-0 before:w-0.5 before:rounded-full before:bg-(--channel-accent)"
      : "before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:rounded-full before:bg-(--channel-accent)";
  });

  const mergedStyle = $derived(
    [accent ? `--channel-accent: ${accent}` : "", style ?? ""]
      .filter(Boolean)
      .join("; ") || undefined
  );

  const attachment = createAttachmentKey();

  // Base UI's state attributes come first, so the caller's props win.
  const mergedProps = $derived({
    "data-dimmed": dimmed ? "" : undefined,
    "data-disabled": disabled ? "" : undefined,
    "data-muted": muted ? "" : undefined,
    "data-orientation": orientation,
    "data-selected": selected ? "" : undefined,
    "data-size": size,
    "data-slot": "channel-strip",
    "data-solo": solo ? "" : undefined,
    "data-variant": variant,
    "aria-labelledby": titleId,
    class: cn(
      channelStripVariants({ orientation, variant }),
      accentClass,
      className
    ),
    role: "group",
    style: mergedStyle,
    ...restProps,
    [attachment]: observeClipping,
  });
</script>

{#snippet content()}
  <div
    class={channelStripLayoutVariants({ orientation })}
    data-slot="channel-strip-layout"
  >
    {@render children?.()}
  </div>
{/snippet}

{#if child}
  {@render child({ content, props: mergedProps })}
{:else}
  <div {...mergedProps}>
    {@render content()}
  </div>
{/if}
