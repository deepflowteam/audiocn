<script lang="ts">
  import { useAudioPlayer } from "$lib/registry/hooks/use-audio-player.svelte.js";
  import { useWaveformData } from "$lib/registry/hooks/use-waveform-data.svelte.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import * as Waveform from "$lib/registry/ui/waveform/index.js";

  import { useDemoTracks } from "../_shared/use-demo-audio.svelte.js";

  const tracks = useDemoTracks();
  const track = $derived(tracks[0]);
  const player = useAudioPlayer(() => ({ src: track?.src }));
  const waveform = useWaveformData(() => track?.src ?? null);
</script>

<div class="flex w-full max-w-lg flex-col gap-3">
  <Waveform.Root
    aria-label="Night Drive"
    class="h-20"
    duration={waveform.duration}
    loading={waveform.status !== "ready"}
    onSeekCommitted={(value) => player.seek(value)}
    peaks={waveform.peaks}
    time={player.time}
  >
    <Waveform.Canvas />
    <Waveform.Cursor />
    <Waveform.Hover />
  </Waveform.Root>
  <Button
    class="self-start"
    disabled={!track}
    onclick={() => player.toggle()}
    size="sm"
    variant="outline"
  >
    {player.playing ? "Pause" : "Play"}
  </Button>
</div>
