<script lang="ts">
  import { useSound } from "$lib/registry/hooks/use-sound.svelte.js";
  import * as SoundPad from "$lib/registry/ui/sound-pad/index.js";
  import type { SoundPadMode } from "$lib/registry/ui/sound-pad/index.js";

  import { DEMO_SOUNDS } from "../_shared/demo-audio.js";
  import { useDemoSounds } from "../_shared/use-demo-audio.svelte.js";

  const MODES: Record<string, SoundPadMode> = {
    drumroll: "hold",
    whoosh: "toggle",
  };

  const modeOf = (id: string) => MODES[id] ?? "one-shot";

  const sounds = useDemoSounds();
  // React gives each pad its own component and `useSound`. The demo sounds
  // are a fixed list, so this example opens one player per sound up front.
  const players = Object.fromEntries(
    DEMO_SOUNDS.map(({ id }) => [
      id,
      useSound(
        () => sounds.find((sound) => sound.id === id)?.src ?? null,
        () => ({ loop: modeOf(id) !== "one-shot" })
      ),
    ])
  );
</script>

<SoundPad.Grid class="w-full max-w-lg" columns={4} hotkeys>
  {#each sounds as sound (sound.id)}
    {@const mode = modeOf(sound.id)}
    {@const player = players[sound.id]}
    <SoundPad.Root
      accent={sound.accent}
      hotkey={sound.hotkey}
      loading={!player?.isLoaded}
      {mode}
      onStop={() => player?.stop()}
      onTrigger={() => player?.play()}
      playing={player?.isPlaying}
    >
      <SoundPad.Label>{sound.label}</SoundPad.Label>
      <SoundPad.Shortcut />
      <SoundPad.Progress
        source={player?.progress}
        variant={mode === "one-shot" ? "bar" : "ring"}
      />
    </SoundPad.Root>
  {/each}
</SoundPad.Grid>
