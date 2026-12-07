// Upstream has no test for this block; these check the port's wiring. jsdom
// has no AudioContext, so the Web Audio graph stays down and only the
// controls and mixer state are exercised.
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SystemAudioMixer from "./system-audio-mixer.svelte";

describe("system audio mixer", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {
      // jsdom has no media pipeline.
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {
      // jsdom has no media pipeline.
    });
  });

  afterEach(() => {
    // Unmount while the media stubs are still in place.
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows only the sources asked for, plus the master", () => {
    render(SystemAudioMixer, { sources: ["music", "sounds"] });
    expect(
      screen.getByRole("slider", { name: "Music volume" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Sounds volume" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Master volume" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("slider", { name: "Microphone volume" })
    ).not.toBeInTheDocument();
  });

  it("moves a channel's gain from its fader, and Reset restores it", async () => {
    render(SystemAudioMixer, { sources: ["music"] });
    const fader = screen.getByRole("slider", { name: "Music volume" });
    expect(fader).toHaveAttribute("aria-valuetext", "−12.0 dB");

    await fireEvent.keyDown(fader, { key: "PageUp" });
    expect(fader).toHaveAttribute("aria-valuetext", "−6.0 dB");

    await fireEvent.click(screen.getByRole("button", { name: "Reset mixer" }));
    expect(fader).toHaveAttribute("aria-valuetext", "−12.0 dB");
  });

  it("mutes a channel from its strip", async () => {
    render(SystemAudioMixer, { sources: ["sounds"] });
    const mute = screen.getByRole("button", { name: "Mute Sounds" });
    await fireEvent.click(mute);
    expect(mute).toHaveAttribute("aria-pressed", "true");
  });
});
