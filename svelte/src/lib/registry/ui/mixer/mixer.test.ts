// Ported from the Mixer cases in components/ui/mixer-and-media.test.tsx.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import MixerHost from "./__tests__/mixer-host.svelte";

describe("Mixer", () => {
  it("shows the empty state without channels", () => {
    render(MixerHost, {});
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(
      document.querySelector("[data-slot='mixer-channels']")?.children
    ).toHaveLength(0);
  });

  it("moves focus to the same control on the next strip with Ctrl+arrow", async () => {
    render(MixerHost, { strips: ["A", "B"] });
    const [first, second] = screen.getAllByRole("slider");
    first?.focus();
    await fireEvent.keyDown(first as HTMLElement, {
      ctrlKey: true,
      key: "ArrowRight",
    });
    expect(document.activeElement).toBe(second);
  });

  it("passes its orientation to the strips", () => {
    render(MixerHost, { strips: ["A"] });
    expect(screen.getByRole("group", { name: "A" })).toHaveAttribute(
      "data-orientation",
      "vertical"
    );
  });
});
