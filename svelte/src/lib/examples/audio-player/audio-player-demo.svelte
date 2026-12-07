<script lang="ts">
  import MusicNotesIcon from "phosphor-svelte/lib/MusicNotesIcon";
  import PauseIcon from "phosphor-svelte/lib/PauseIcon";
  import PlayIcon from "phosphor-svelte/lib/PlayIcon";
  import SkipBackIcon from "phosphor-svelte/lib/SkipBackIcon";
  import SkipForwardIcon from "phosphor-svelte/lib/SkipForwardIcon";

  import * as AudioPlayer from "$lib/registry/ui/audio-player/index.js";

  import { useDemoTracks } from "../_shared/use-demo-audio.svelte.js";

  const tracks = useDemoTracks();
  const track = $derived(tracks[0]);
</script>

<AudioPlayer.Root
  class="w-full max-w-md flex-col items-stretch rounded-xl border p-4"
  src={track?.src}
>
  <div class="flex items-center gap-3">
    <span
      class="flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"
    >
      <MusicNotesIcon class="size-5" />
    </span>
    <div class="flex min-w-0 flex-col">
      <AudioPlayer.Title>{track?.title ?? "Loading…"}</AudioPlayer.Title>
      <AudioPlayer.Description>{track?.artist}</AudioPlayer.Description>
    </div>
  </div>
  <div class="flex items-center gap-2">
    <AudioPlayer.Time />
    <AudioPlayer.Seek />
    <AudioPlayer.Time type="remaining" />
  </div>
  <div class="flex items-center justify-between">
    <AudioPlayer.Controls>
      <AudioPlayer.SkipBack>
        <SkipBackIcon />
      </AudioPlayer.SkipBack>
      <AudioPlayer.Play>
        {#snippet children({ playing })}
          {#if playing}
            <PauseIcon weight="fill" />
          {:else}
            <PlayIcon weight="fill" />
          {/if}
        {/snippet}
      </AudioPlayer.Play>
      <AudioPlayer.SkipForward>
        <SkipForwardIcon />
      </AudioPlayer.SkipForward>
    </AudioPlayer.Controls>
    <AudioPlayer.Volume />
  </div>
</AudioPlayer.Root>
