// Ported from components/ui/controls.test.tsx (VolumeControl).
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import VolumeControl from "./volume-control.svelte";

describe("VolumeControl", () => {
  it("mutes and restores the last audible volume", async () => {
    const onValueChange = vi.fn();
    render(VolumeControl, { defaultValue: 0, onValueChange });
    const mute = screen.getByRole("button", { name: "Mute" });
    expect(mute).toHaveAttribute("data-level", "muted");
    await fireEvent.click(mute);
    await fireEvent.click(screen.getByRole("button", { name: "Unmute" }));
    expect(onValueChange).toHaveBeenCalledWith(1);
  });

  // The slider's keyboard and ARIA come from Base UI upstream; bits-ui differs.
  it("is a slider over the position, described as a percentage", () => {
    render(VolumeControl, { defaultValue: 0.25 });
    const slider = screen.getByRole("slider", { name: "Volume" });
    expect(slider).toHaveAttribute("aria-valuemin", "0");
    expect(slider).toHaveAttribute("aria-valuemax", "1");
    expect(slider).toHaveAttribute("aria-valuenow", "0.5");
    expect(slider).toHaveAttribute("aria-valuetext", "25%");
    expect(slider).toHaveAttribute("aria-orientation", "horizontal");
    expect(slider).toHaveAttribute("data-slot", "volume-control-thumb");
    expect(screen.getByRole("group", { name: "Volume" })).toHaveAttribute(
      "data-level",
      "low"
    );
  });

  it("steps along the perceptual curve and commits keyboard changes", async () => {
    const onValueChange = vi.fn();
    const onValueCommitted = vi.fn();
    render(VolumeControl, {
      defaultValue: 0.25,
      onValueChange,
      onValueCommitted,
    });
    const slider = screen.getByRole("slider");
    await fireEvent.keyDown(slider, { key: "ArrowUp" });
    expect(onValueChange.mock.lastCall?.[0]).toBeCloseTo(0.55 ** 2);
    expect(onValueCommitted).toHaveBeenCalledTimes(1);
    expect(slider).toHaveAttribute("aria-valuenow", "0.55");
    await fireEvent.keyDown(slider, { key: "Home" });
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    expect(slider).toHaveAttribute("aria-valuetext", "0%");
    await fireEvent.keyDown(slider, { key: "End" });
    expect(onValueChange).toHaveBeenLastCalledWith(1);
    // Already at the end: nothing to report.
    await fireEvent.keyDown(slider, { key: "End" });
    expect(onValueChange).toHaveBeenCalledTimes(3);
    expect(onValueCommitted).toHaveBeenCalledTimes(3);
  });

  it("shows a muted slider at zero and unmutes when it moves", async () => {
    const onMutedChange = vi.fn();
    render(VolumeControl, {
      defaultMuted: true,
      defaultValue: 1,
      onMutedChange,
    });
    const slider = screen.getByRole("slider");
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    expect(slider).toHaveAttribute("aria-valuetext", "Muted");
    await fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(onMutedChange).toHaveBeenCalledWith(false);
    expect(slider).toHaveAttribute("aria-valuenow", "0.05");
  });
});
