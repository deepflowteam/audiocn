<script lang="ts">
  import TrackList from "../track-list.svelte";
  import TrackListItem from "../track-list-item.svelte";

  let { onSelect }: { onSelect?: () => void } = $props();
</script>

<TrackList>
  <TrackListItem active {onSelect}>One</TrackListItem>
  <TrackListItem>Two</TrackListItem>
</TrackList>
