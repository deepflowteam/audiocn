<script lang="ts">
  import { formatTime } from "$lib/registry/lib/audio/time.js";
  import * as Waveform from "$lib/registry/ui/waveform/index.js";

  const peaks = Float32Array.from({ length: 320 }, (_, index) =>
    Math.min(
      1,
      0.2 + Math.abs(Math.sin(index * 0.21)) * 0.6 + (index % 40 < 4 ? 0.3 : 0)
    )
  );

  let region = $state({ end: 22, start: 9 });
</script>

<div class="flex w-full max-w-lg flex-col gap-2">
  <Waveform.Root
    aria-label="Episode"
    class="h-20"
    duration={60}
    {peaks}
    variant="mirror"
  >
    <Waveform.Canvas />
    <Waveform.Region
      end={region.end}
      onValueChange={(next) => {
        region = next;
      }}
      start={region.start}
    />
    <Waveform.Marker time={40}>Intro ends</Waveform.Marker>
    <Waveform.Cursor />
  </Waveform.Root>
  <p class="font-mono text-xs text-muted-foreground">
    Clip {formatTime(region.start)} – {formatTime(region.end)}
  </p>
</div>
