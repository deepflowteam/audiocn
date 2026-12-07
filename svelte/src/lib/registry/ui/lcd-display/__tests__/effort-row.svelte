<script lang="ts">
  import LcdDisplay from "../lcd-display.svelte";
  import LcdDisplayLabel from "../lcd-display-label.svelte";
  import LcdDisplayRow from "../lcd-display-row.svelte";
  import LcdDisplaySelect from "../lcd-display-select.svelte";
  import LcdDisplaySelectContent from "../lcd-display-select-content.svelte";
  import LcdDisplaySelectItem from "../lcd-display-select-item.svelte";
  import LcdDisplaySelectTrigger from "../lcd-display-select-trigger.svelte";

  const EFFORTS = [
    { label: "Low", value: "low" },
    { label: "High", value: "high" },
  ];

  let {
    onValueChange,
    labelId,
    style,
    bare = false,
  }: {
    onValueChange?: (value: string) => void;
    /** An id of the caller's own on the label. */
    labelId?: string;
    /** Inline style of the display. */
    style?: string;
    /** Only the select, outside any display. */
    bare?: boolean;
  } = $props();
</script>

{#snippet select(label?: string)}
  <LcdDisplaySelect defaultValue="high" items={EFFORTS} {onValueChange}>
    <LcdDisplaySelectTrigger aria-label={label} />
    <LcdDisplaySelectContent>
      {#each EFFORTS as item (item.value)}
        <LcdDisplaySelectItem value={item.value}>
          {item.label}
        </LcdDisplaySelectItem>
      {/each}
    </LcdDisplaySelectContent>
  </LcdDisplaySelect>
{/snippet}

{#if bare}
  {@render select("Effort")}
{:else}
  <LcdDisplay {style}>
    <LcdDisplayRow>
      <LcdDisplayLabel id={labelId}>Effort</LcdDisplayLabel>
      {@render select()}
    </LcdDisplayRow>
  </LcdDisplay>
{/if}
