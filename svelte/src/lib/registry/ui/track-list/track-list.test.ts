// Ported from the TrackList case in components/ui/mixer-and-media.test.tsx.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

import TrackListHost from "./__tests__/track-list-host.svelte";

describe("TrackList", () => {
  it("selects with Enter and moves with the arrow keys", async () => {
    const onSelect = vi.fn();
    render(TrackListHost, { onSelect });
    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveAttribute("aria-current", "true");
    first?.focus();
    await fireEvent.keyDown(first as HTMLElement, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledTimes(1);
    await fireEvent.keyDown(first as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(second);
  });

  it("selects on click", async () => {
    const onSelect = vi.fn();
    render(TrackListHost, { onSelect });
    await fireEvent.click(screen.getByText("One"));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
