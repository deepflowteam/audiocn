import Actions from "./channel-strip-actions.svelte";
import Controls from "./channel-strip-controls.svelte";
import Description from "./channel-strip-description.svelte";
import Fader from "./channel-strip-fader.svelte";
import Header from "./channel-strip-header.svelte";
import Icon from "./channel-strip-icon.svelte";
import Meter from "./channel-strip-meter.svelte";
import Notice from "./channel-strip-notice.svelte";
import Status from "./channel-strip-status.svelte";
import Text from "./channel-strip-text.svelte";
import Title from "./channel-strip-title.svelte";
import Value from "./channel-strip-value.svelte";
import Root from "./channel-strip.svelte";

export {
  channelStripLayoutVariants,
  channelStripVariants,
  useChannelStrip,
} from "./context.js";
export type {
  ChannelStripContextValue,
  ChannelStripNoticeVariant,
  ChannelStripVariant,
} from "./context.js";
export type { ChannelStripProps } from "./channel-strip.svelte";
export type { ChannelStripNoticeProps } from "./channel-strip-notice.svelte";
export type {
  ChannelStripStatusProps,
  ChannelStripStatusTone,
} from "./channel-strip-status.svelte";

export {
  Actions,
  Actions as ChannelStripActions,
  Controls,
  Controls as ChannelStripControls,
  Description,
  Description as ChannelStripDescription,
  Fader,
  Fader as ChannelStripFader,
  Header,
  Header as ChannelStripHeader,
  Icon,
  Icon as ChannelStripIcon,
  Meter,
  Meter as ChannelStripMeter,
  Notice,
  Notice as ChannelStripNotice,
  Root,
  Root as ChannelStrip,
  Status,
  Status as ChannelStripStatus,
  Text,
  Text as ChannelStripText,
  Title,
  Title as ChannelStripTitle,
  Value,
  Value as ChannelStripValue,
};
