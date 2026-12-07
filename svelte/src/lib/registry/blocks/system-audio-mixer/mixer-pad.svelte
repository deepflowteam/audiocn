<script lang="ts">
  import { useSound } from "$lib/registry/hooks/use-sound.svelte.js";
  import * as SoundPad from "$lib/registry/ui/sound-pad/index.js";

  import type { MixerSound } from "./system-audio-mixer.svelte";

  let { sound, bus }: { sound: MixerSound; bus: AudioNode | null } = $props();

  const player = useSound(
    () => sound.src,
    () => ({ destination: bus })
  );
</script>

<SoundPad.Root
  accent={sound.accent}
  hotkey={sound.hotkey}
  loading={!player.isLoaded}
  onTrigger={() => player.play()}
  playing={player.isPlaying}
  size="sm"
>
  <SoundPad.Label>{sound.label}</SoundPad.Label>
  <SoundPad.Shortcut />
  <SoundPad.Progress source={player.progress} />
</SoundPad.Root>
