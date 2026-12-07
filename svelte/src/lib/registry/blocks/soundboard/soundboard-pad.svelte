<script lang="ts" module>
  import type { SoundboardSound } from "./soundboard.svelte";

  export interface SoundboardPadProps {
    sound: SoundboardSound;
    bus: AudioNode | null;
    onChange: (sound: SoundboardSound) => void;
    onRemove: () => void;
  }
</script>

<script lang="ts">
  import { useSound } from "$lib/registry/hooks/use-sound.svelte.js";
  import * as ContextMenu from "$lib/registry/ui/context-menu/index.js";
  import * as SoundPad from "$lib/registry/ui/sound-pad/index.js";
  import type { SoundPadMode } from "$lib/registry/ui/sound-pad/index.js";

  let { sound, bus, onChange, onRemove }: SoundboardPadProps = $props();

  const MODES: { value: SoundPadMode; label: string }[] = [
    { label: "One shot", value: "one-shot" },
    { label: "Toggle", value: "toggle" },
    { label: "Hold", value: "hold" },
    { label: "Loop", value: "loop" },
  ];

  const VOLUMES = [1, 0.75, 0.5, 0.25];

  const mode = $derived(sound.mode ?? "one-shot");
  const player = useSound(
    () => sound.src,
    () => ({
      destination: bus,
      interrupt: mode !== "one-shot",
      loop: mode === "loop",
      volume: sound.volume ?? 1,
    })
  );

  /** Stops every voice of this pad. The board's "Stop all" calls it. */
  export const stop = (): void => player.stop();
</script>

<ContextMenu.Root>
  <ContextMenu.Trigger>
    {#snippet child({ props })}
      <SoundPad.Root
        {...props}
        accent={sound.accent}
        hotkey={sound.hotkey}
        loading={!player.isLoaded}
        {mode}
        onStop={() => player.stop()}
        onTrigger={() => player.play()}
        playing={player.isPlaying}
      >
        <SoundPad.Label>{sound.label}</SoundPad.Label>
        <SoundPad.Shortcut />
        <SoundPad.Progress source={player.progress} />
      </SoundPad.Root>
    {/snippet}
  </ContextMenu.Trigger>
  <ContextMenu.Content class="w-48">
    <ContextMenu.Group>
      <ContextMenu.Label>Mode</ContextMenu.Label>
      <ContextMenu.RadioGroup
        onValueChange={(value) =>
          onChange({ ...sound, mode: value as SoundPadMode })}
        value={mode}
      >
        {#each MODES as option (option.value)}
          <ContextMenu.RadioItem closeOnSelect={false} value={option.value}>
            {option.label}
          </ContextMenu.RadioItem>
        {/each}
      </ContextMenu.RadioGroup>
    </ContextMenu.Group>
    <ContextMenu.Separator />
    <ContextMenu.Group>
      <ContextMenu.Label>Volume</ContextMenu.Label>
      <ContextMenu.RadioGroup
        onValueChange={(value) => onChange({ ...sound, volume: Number(value) })}
        value={String(sound.volume ?? 1)}
      >
        {#each VOLUMES as volume (volume)}
          <ContextMenu.RadioItem closeOnSelect={false} value={String(volume)}>
            {Math.round(volume * 100)}%
          </ContextMenu.RadioItem>
        {/each}
      </ContextMenu.RadioGroup>
    </ContextMenu.Group>
    <ContextMenu.Separator />
    <ContextMenu.Group>
      <ContextMenu.Item onSelect={onRemove} variant="destructive">
        Remove
      </ContextMenu.Item>
    </ContextMenu.Group>
  </ContextMenu.Content>
</ContextMenu.Root>
