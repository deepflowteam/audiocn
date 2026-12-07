<script lang="ts">
  import DotsThreeIcon from "phosphor-svelte/lib/DotsThreeIcon";

  import { formatTime } from "$lib/registry/lib/audio/time.js";
  import { Button } from "$lib/registry/ui/button/index.js";
  import * as TrackList from "$lib/registry/ui/track-list/index.js";

  const tracks = [
    {
      artist: "audiocn",
      duration: 19.2,
      id: "night-drive",
      title: "Night Drive",
    },
    { artist: "audiocn", duration: 24, id: "low-tide", title: "Low Tide" },
    { artist: "audiocn", duration: 13.7, id: "arcade", title: "Arcade" },
    {
      artist: "Not available",
      duration: 201,
      id: "locked",
      title: "Unreleased",
    },
  ];

  let current = $state("low-tide");
  let playing = $state(true);
</script>

<TrackList.Root class="max-w-md" variant="outline">
  {#each tracks as track, index (track.id)}
    <TrackList.Item
      active={track.id === current}
      disabled={track.id === "locked"}
      onSelect={() => {
        playing = track.id === current ? !playing : true;
        current = track.id;
      }}
      playing={track.id === current && playing}
    >
      <TrackList.ItemIndex>{index + 1}</TrackList.ItemIndex>
      <TrackList.ItemContent>
        <TrackList.ItemTitle>{track.title}</TrackList.ItemTitle>
        <TrackList.ItemDescription>{track.artist}</TrackList.ItemDescription>
      </TrackList.ItemContent>
      <TrackList.ItemDuration>
        {formatTime(track.duration)}
      </TrackList.ItemDuration>
      <TrackList.ItemActions>
        <Button
          aria-label="More options for {track.title}"
          size="icon-xs"
          variant="ghost"
        >
          <DotsThreeIcon />
        </Button>
      </TrackList.ItemActions>
    </TrackList.Item>
  {/each}
</TrackList.Root>
