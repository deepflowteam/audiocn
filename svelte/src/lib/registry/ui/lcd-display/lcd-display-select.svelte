<script lang="ts" module>
  import type { Snippet } from "svelte";

  export interface LcdDisplaySelectItemData {
    value: string;
    label: string;
    disabled?: boolean;
  }

  export interface LcdDisplaySelectProps {
    /** The selected value. Bindable. */
    value?: string;
    /** The value selected at first, for a select the caller does not control. */
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** The choices, so the trigger shows a label before the popup has opened. */
    items?: readonly LcdDisplaySelectItemData[];
    /** Whether the popup is open. Bindable. */
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    disabled?: boolean;
    required?: boolean;
    /** Name of the form field. */
    name?: string;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { Select as SelectPrimitive } from "bits-ui";
  import { untrack } from "svelte";

  /** A row value the user can change, built on bits-ui's Select. */
  let {
    value = $bindable(),
    defaultValue,
    items,
    open = $bindable(false),
    children,
    ...restProps
  }: LcdDisplaySelectProps = $props();

  // Only the first value: after that the select holds its own.
  untrack(() => {
    if (value === undefined && defaultValue !== undefined) {
      value = defaultValue;
    }
  });
</script>

<SelectPrimitive.Root
  bind:open
  bind:value
  items={items ? [...items] : undefined}
  type="single"
  {...restProps}
>
  {@render children?.()}
</SelectPrimitive.Root>
