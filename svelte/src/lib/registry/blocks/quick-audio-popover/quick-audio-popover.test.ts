// Upstream has no test for this block; these check the port's wiring.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import QuickAudioPopover from "./quick-audio-popover.svelte";

describe("quick audio popover", () => {
  it("opens microphone and system audio controls from its trigger", async () => {
    render(QuickAudioPopover);
    const trigger = screen.getByRole("button", { name: "Audio settings" });
    await fireEvent.click(trigger);

    expect(await screen.findByText("Microphone")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn on" })).toBeEnabled();
    // Mute needs a live microphone.
    expect(screen.getByRole("button", { name: "Mute" })).toBeDisabled();
    expect(
      screen.getByRole("switch", { name: "System audio" })
    ).toBeInTheDocument();
  });
});
