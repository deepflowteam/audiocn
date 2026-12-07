<script lang="ts" generics="T">
  import { untrack } from "svelte";

  import { setAudioContext } from "../use-audio-context.svelte.js";

  let props: {
    /** Provided to the hook as with `setAudioContext`, when given. */
    audioContext?: AudioContext;
    hook: () => T;
    onResult: (result: T) => void;
  } = $props();

  // Runs once, while the component initialises, like a hook call in React.
  untrack(() => {
    const { audioContext, hook, onResult } = props;
    if (audioContext) {
      setAudioContext(() => audioContext);
    }
    onResult(hook());
  });
</script>
