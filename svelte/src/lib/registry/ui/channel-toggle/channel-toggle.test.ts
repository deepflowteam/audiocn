// Ported from components/ui/controls.test.tsx (MuteToggle).
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import { AudioConfigProvider } from "./__tests__/hosts.js";
import ChannelToggle from "./channel-toggle.svelte";
import MuteToggle from "./mute-toggle.svelte";
import SoloToggle from "./solo-toggle.svelte";

describe("MuteToggle", () => {
  it("toggles its pressed state", async () => {
    const onPressedChange = vi.fn();
    render(MuteToggle, { onPressedChange });
    const toggle = screen.getByRole("button", { name: "Mute" });
    await fireEvent.click(toggle);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    // Base UI's pressed state, which the tone classes style.
    expect(toggle).toHaveAttribute("data-pressed");
    expect(toggle).toHaveAttribute("data-slot", "mute-toggle");
    expect(toggle).toHaveAttribute("data-tone", "mute");
  });

  it("stays put when controlled without an update", async () => {
    render(SoloToggle, { onPressedChange: vi.fn(), pressed: false });
    const toggle = screen.getByRole("button", { name: "Solo" });
    await fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(toggle).not.toHaveAttribute("data-pressed");
  });

  it("starts pressed with defaultPressed", () => {
    render(ChannelToggle, { "aria-label": "Record arm", defaultPressed: true });
    const toggle = screen.getByRole("button", { name: "Record arm" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle).toHaveAttribute("data-slot", "channel-toggle");
    expect(toggle).toHaveAttribute("data-tone", "neutral");
  });

  it("is disabled by the surrounding strip", () => {
    render(AudioConfigProvider, { value: { disabled: true } });
    expect(screen.getByRole("button", { name: "Mute" })).toBeDisabled();
  });
});
