import Artwork from "./audio-player-artwork.svelte";
import Controls from "./audio-player-controls.svelte";
import Description from "./audio-player-description.svelte";
import Loop from "./audio-player-loop.svelte";
import Next from "./audio-player-next.svelte";
import Play from "./audio-player-play.svelte";
import Previous from "./audio-player-previous.svelte";
import Rate from "./audio-player-rate.svelte";
import Seek from "./audio-player-seek.svelte";
import SkipBack from "./audio-player-skip-back.svelte";
import SkipForward from "./audio-player-skip-forward.svelte";
import Time from "./audio-player-time.svelte";
import Title from "./audio-player-title.svelte";
import Volume from "./audio-player-volume.svelte";
import Root from "./audio-player.svelte";

export { useAudioPlayerContext } from "./context.js";
export type { AudioPlayerProps } from "./audio-player.svelte";
export type { AudioPlayerArtworkProps } from "./audio-player-artwork.svelte";
export type { AudioPlayerControlsProps } from "./audio-player-controls.svelte";
export type { AudioPlayerDescriptionProps } from "./audio-player-description.svelte";
export type { AudioPlayerLoopProps } from "./audio-player-loop.svelte";
export type { AudioPlayerNextProps } from "./audio-player-next.svelte";
export type { AudioPlayerPlayProps } from "./audio-player-play.svelte";
export type { AudioPlayerPreviousProps } from "./audio-player-previous.svelte";
export type { AudioPlayerRateProps } from "./audio-player-rate.svelte";
export type { AudioPlayerSeekProps } from "./audio-player-seek.svelte";
export type { AudioPlayerSkipProps } from "./audio-player-skip-back.svelte";
export type {
  AudioPlayerTimeProps,
  AudioPlayerTimeType,
} from "./audio-player-time.svelte";
export type { AudioPlayerTitleProps } from "./audio-player-title.svelte";
export type { AudioPlayerVolumeProps } from "./audio-player-volume.svelte";

export {
  Artwork,
  Artwork as AudioPlayerArtwork,
  Controls,
  Controls as AudioPlayerControls,
  Description,
  Description as AudioPlayerDescription,
  Loop,
  Loop as AudioPlayerLoop,
  Next,
  Next as AudioPlayerNext,
  Play,
  Play as AudioPlayerPlay,
  Previous,
  Previous as AudioPlayerPrevious,
  Rate,
  Rate as AudioPlayerRate,
  Root,
  Root as AudioPlayer,
  Seek,
  Seek as AudioPlayerSeek,
  SkipBack,
  SkipBack as AudioPlayerSkipBack,
  SkipForward,
  SkipForward as AudioPlayerSkipForward,
  Time,
  Time as AudioPlayerTime,
  Title,
  Title as AudioPlayerTitle,
  Volume,
  Volume as AudioPlayerVolume,
};
