// Ported from the AudioPlayer cases in components/ui/mixer-and-media.test.tsx
// and components/ui/controls-effects.test.tsx.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import type { AudioPlayerController } from "$lib/registry/hooks/use-audio-player.svelte.js";

import AudioPlayerHost from "./__tests__/audio-player-host.svelte";
import AudioPlayerArtwork from "./audio-player-artwork.svelte";
import AudioPlayer from "./audio-player.svelte";

const controller = (
  overrides: Partial<AudioPlayerController> = {}
): AudioPlayerController => ({
  buffered: 0,
  currentTime: 84,
  duration: 220,
  element: null,
  error: null,
  loop: false,
  muted: false,
  pause: vi.fn(),
  play: vi.fn(async () => {}),
  playbackRate: 1,
  playing: false,
  seek: vi.fn(),
  setLoop: vi.fn(),
  setMuted: vi.fn(),
  setPlaybackRate: vi.fn(),
  setVolume: vi.fn(),
  status: "paused",
  time: { subscribe: () => () => {} },
  toggle: vi.fn(async () => {}),
  volume: 1,
  ...overrides,
});

describe("AudioPlayer", () => {
  it("distinguishes meaningful artwork from decorative artwork", async () => {
    const { rerender } = render(AudioPlayerArtwork, {
      alt: "Night Drive album cover",
      src: "/cover.png",
    });
    expect(
      screen.getByRole("img", { name: "Night Drive album cover" })
    ).toBeInTheDocument();
    await rerender({ alt: undefined, src: "/cover.png" });
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByRole("presentation")).toHaveAttribute("alt", "");
  });

  it("renders parts bound to an external player", async () => {
    const player = controller();
    render(AudioPlayerHost, { parts: "transport", player });
    await fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(player.toggle).toHaveBeenCalled();
    expect(screen.getByText("1:24")).toBeInTheDocument();
    expect(screen.getByText("−2:16")).toBeInTheDocument();
  });

  it("handles keyboard shortcuts", async () => {
    const player = controller();
    render(AudioPlayerHost, { parts: "focus", player });
    const target = screen.getByText("focus target");
    await fireEvent.keyDown(target, { key: "ArrowRight" });
    expect(player.seek).toHaveBeenCalledWith(89);
    await fireEvent.keyDown(target, { key: "m" });
    expect(player.setMuted).toHaveBeenCalledWith(true);
    await fireEvent.keyDown(target, { key: "k" });
    expect(player.toggle).toHaveBeenCalled();
  });

  it("reports time changes, not parent re-renders", async () => {
    const player = controller({ currentTime: 12 });
    const reported: number[] = [];
    const { rerender } = render(AudioPlayer, {
      "aria-label": "Player",
      onTimeUpdate: (time: number) => reported.push(time),
      player,
    });
    const calls = reported.length;
    await rerender({ "aria-label": "Player, again" });
    expect(reported).toHaveLength(calls);
  });

  // The seek slider's keyboard comes from Base UI upstream; bits-ui differs.
  it("seeks from the slider by step and leaves its arrows to it", async () => {
    const player = controller();
    render(AudioPlayerHost, { parts: "seek", player });
    const slider = screen.getByRole("slider", { name: "Seek" });
    expect(slider).toHaveAttribute("aria-valuetext", "1:24 of 3:40");
    expect(slider).toHaveAttribute("aria-valuemax", "220");
    await fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(player.seek).toHaveBeenLastCalledWith(89);
    await fireEvent.keyDown(slider, { key: "ArrowLeft", shiftKey: true });
    expect(player.seek).toHaveBeenLastCalledWith(69);
    await fireEvent.keyDown(slider, { key: "End" });
    expect(player.seek).toHaveBeenLastCalledWith(220);
    expect(player.seek).toHaveBeenCalledTimes(3);
  });

  it("disables the seek slider until the duration is known", () => {
    render(AudioPlayerHost, {
      parts: "seek",
      player: controller({ currentTime: 0, duration: 0 }),
    });
    expect(screen.getByRole("slider", { name: "Seek" })).toHaveAttribute(
      "tabindex",
      "-1"
    );
    expect(
      document.querySelector("[data-slot='audio-player-seek']")
    ).toHaveAttribute("data-disabled", "");
  });
});
