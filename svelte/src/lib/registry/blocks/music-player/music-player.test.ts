// Ported from the music player case in components/blocks/blocks.test.tsx. The
// page-wide id check is in ../blocks.test.ts.
import { render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFrameEmitter } from "$lib/registry/lib/audio/frame-source.js";
import type { MeterFrame } from "$lib/registry/lib/audio/types.js";

import { createFakeAudioContext } from "../../../../test/fake-audio.js";
import MusicPlayerHost from "./__tests__/music-player-host.svelte";

const TRACKS = [{ id: "demo", src: "demo.wav", title: "Demo" }];

describe("music player driving Web Audio", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {
      // jsdom has no media pipeline.
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {
      // jsdom has no media pipeline.
    });
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("a duck schedules its own release, so silence brings the music back", () => {
    const { context, gains } = createFakeAudioContext();
    const voice = createFrameEmitter<MeterFrame>();
    render(MusicPlayerHost, {
      player: { defaultTracks: TRACKS, duckingSource: voice },
      provided: context,
    });
    voice.emit({ channels: [{ peakDb: -10, rmsDb: -20 }] });
    flushSync();

    const calls = gains.flatMap((node) => node.gain.setTargetAtTime.mock.calls);
    // Ducked now, and back to unity once the hold runs out with no new frame.
    expect(calls.some(([value, at]) => value < 1 && at === 0)).toBe(true);
    expect(calls.some(([value, at]) => value === 1 && at > 0)).toBe(true);
  });
});
