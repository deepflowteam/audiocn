<script lang="ts" module>
  import type { Snippet } from "svelte";

  export interface DialProviderProps {
    /** The turn shown by the cap and pointer: degrees clockwise from 12 o'clock. */
    angle: number;
    /** The cap inside reports its outer radius, or null when it goes away. */
    onCapRadiusChange?: (radius: number | null) => void;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { setDial } from "./context.js";

  /**
   * Lets KnobCap and KnobPointer turn inside any dial, not only a Knob. A dial
   * that hugs its cap sizes its drag area from `onCapRadiusChange`.
   */
  let { angle, onCapRadiusChange, children }: DialProviderProps = $props();

  setDial({
    get angle() {
      return angle;
    },
    get onCapRadiusChange() {
      return onCapRadiusChange;
    },
  });
</script>

{@render children?.()}
