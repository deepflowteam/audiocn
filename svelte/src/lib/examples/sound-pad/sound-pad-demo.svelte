<script lang="ts">
  import MegaphoneIcon from "phosphor-svelte/lib/MegaphoneIcon";

  import { useSound } from "$lib/registry/hooks/use-sound.svelte.js";
  import * as SoundPad from "$lib/registry/ui/sound-pad/index.js";

  import { useDemoSounds } from "../_shared/use-demo-audio.svelte.js";

  const sounds = useDemoSounds();
  const airhorn = useSound(() => sounds[0]?.src ?? null);
</script>

<SoundPad.Root
  accent="oklch(0.7 0.2 30)"
  class="w-40"
  hotkey="1"
  loading={!airhorn.isLoaded}
  onTrigger={() => airhorn.play()}
  playing={airhorn.isPlaying}
>
  <SoundPad.Icon>
    <MegaphoneIcon />
  </SoundPad.Icon>
  <SoundPad.Label>Airhorn</SoundPad.Label>
  <SoundPad.Shortcut />
  <SoundPad.Progress source={airhorn.progress} />
</SoundPad.Root>
