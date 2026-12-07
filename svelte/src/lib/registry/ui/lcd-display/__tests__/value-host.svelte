<script lang="ts">
  import LcdDisplayValue from "../lcd-display-value.svelte";

  let {
    text,
    live,
    onRef,
  }: {
    text: string;
    live?: boolean;
    onRef?: (element: HTMLElement | null) => void;
  } = $props();

  let element = $state<HTMLElement | null>(null);

  $effect(() => {
    onRef?.(element);
  });
</script>

<LcdDisplayValue bind:ref={element} {live}>
  {text}
</LcdDisplayValue>
