// Ported from the SystemAudioSettings cases of components/blocks/blocks.test.tsx.
// The page-wide id check renders the blocks of this folder only; the other
// blocks' tests repeat it for theirs.
import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeAudioContext } from "../../../../test/fake-audio.js";
import SystemAudioSettings from "./system-audio-settings.svelte";
import TickingParent from "./__tests__/ticking-parent.svelte";
import TwoSettings from "./__tests__/two-settings.svelte";

describe("system audio settings rendered twice on one page", () => {
  it("keeps every DOM id unique", () => {
    render(TwoSettings);
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

const setDisplayMedia = (getDisplayMedia: () => Promise<MediaStream>) => {
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      addEventListener: vi.fn(),
      getDisplayMedia,
      removeEventListener: vi.fn(),
    },
  });
};

const audioStream = () => {
  const track = { addEventListener: vi.fn(), stop: vi.fn() };
  return {
    getAudioTracks: () => [track],
    getTracks: () => [track],
    getVideoTracks: () => [],
  } as unknown as MediaStream;
};

describe("system audio settings driving Web Audio", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "MediaStream",
      class {
        readonly tracks: MediaStreamTrack[];
        constructor(tracks: MediaStreamTrack[]) {
          this.tracks = tracks;
        }
        getTracks() {
          return this.tracks;
        }
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, "mediaDevices");
  });

  it("the switch restarts a capture that ended while enabled stayed true", async () => {
    const getDisplayMedia = vi.fn(() =>
      Promise.reject(new DOMException("Cancelled", "NotAllowedError"))
    );
    setDisplayMedia(getDisplayMedia);
    render(SystemAudioSettings, { enabled: true, onEnabledChange: vi.fn() });
    await waitFor(() => {
      expect(getDisplayMedia).toHaveBeenCalledTimes(1);
    });

    await fireEvent.click(
      await screen.findByRole("switch", { name: /capture system audio/iu })
    );
    await waitFor(() => {
      expect(getDisplayMedia).toHaveBeenCalledTimes(2);
    });
  });

  it("parent re-renders don't rebuild the live source", async () => {
    const { context, fake } = createFakeAudioContext();
    setDisplayMedia(() => Promise.resolve(audioStream()));
    const streams: (MediaStream | null)[] = [];
    render(TickingParent, {
      audioContext: context,
      onStream: (stream) => streams.push(stream),
    });
    await fireEvent.click(
      screen.getByRole("switch", { name: /capture system audio/iu })
    );
    await waitFor(() => {
      expect(fake.createMediaStreamSource).toHaveBeenCalledTimes(1);
    });
    const reported = streams.length;

    for (let tick = 0; tick < 3; tick += 1) {
      await fireEvent.click(screen.getByRole("button", { name: "Tick" }));
    }
    expect(fake.createMediaStreamSource).toHaveBeenCalledTimes(1);
    expect(streams).toHaveLength(reported);
  });
});
