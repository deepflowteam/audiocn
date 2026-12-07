<script lang="ts">
  import MicSetup from "../mic-setup/mic-setup.svelte";
  import MusicPlayer from "../music-player/music-player.svelte";
  import SystemAudioSettings from "../system-audio-settings/system-audio-settings.svelte";

  const TRACKS = [{ id: "demo", src: "demo.wav", title: "Demo" }];
</script>

<MicSetup />
<MicSetup />
<MusicPlayer defaultTracks={TRACKS} duckingSource={null} />
<MusicPlayer defaultTracks={TRACKS} duckingSource={null} />
<SystemAudioSettings />
<SystemAudioSettings />
