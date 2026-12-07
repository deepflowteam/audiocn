// Ported from the MicSetup cases of components/blocks/blocks.test.tsx. The
// page-wide id check renders the blocks of this folder only; the other
// blocks' tests repeat it for theirs.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import TwoMicSetups from "./__tests__/two-mic-setups.svelte";

describe("mic setup rendered twice on one page", () => {
  it("keeps every DOM id unique", () => {
    render(TwoMicSetups);
    const ids = [...document.querySelectorAll("[id]")].map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("toggles the switch of the instance whose label was clicked", async () => {
    render(TwoMicSetups);
    const [, secondLabel] = screen.getAllByText("Mute microphone");
    const [first, second] = screen.getAllByRole("switch", {
      name: "Mute microphone",
    });
    await fireEvent.click(secondLabel as HTMLElement);
    expect(second).toHaveAttribute("aria-checked", "true");
    expect(first).toHaveAttribute("aria-checked", "false");
  });
});
