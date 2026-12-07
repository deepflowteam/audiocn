// Ported from the ChannelStrip cases in components/ui/mixer-and-media.test.tsx
// and components/ui/meters-effects.test.tsx.
import { render, screen, waitFor } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import StripHost from "./__tests__/strip-host.svelte";

describe("ChannelStrip", () => {
  it("is a named group that passes its orientation down", () => {
    render(StripHost, {
      muted: true,
      orientation: "vertical",
      withMeter: true,
    });
    const strip = screen.getByRole("group", { name: "Mic" });
    expect(strip).toHaveAttribute("data-muted");
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("data-orientation", "vertical");
    expect(meter).toHaveAttribute("data-dimmed");
  });

  it("lays its parts out on an inner grid and keeps console strips from shrinking", async () => {
    const { rerender } = render(StripHost, {});
    const strip = screen.getByRole("group", { name: "Mic" });
    const layout = strip.querySelector('[data-slot="channel-strip-layout"]');
    expect(layout).toContainElement(screen.getByText("Mic"));
    expect(strip.className).toContain("@container/channel-strip");
    await rerender({ orientation: "vertical" });
    expect(screen.getByRole("group", { name: "Mic" })).toHaveClass("shrink-0");
  });

  it("reserves a fader row only when the strip has a fader", () => {
    render(StripHost, {});
    const layout = screen
      .getByRole("group", { name: "Mic" })
      .querySelector('[data-slot="channel-strip-layout"]');
    const classes = layout?.className.split(" ") ?? [];
    // Without a fader, the stacked and the wide layout are one meter row.
    expect(classes).toContain(
      "[grid-template-areas:'header_header_header'_'meter_value_controls']"
    );
    expect(classes).toContain(
      "@xl/channel-strip:[grid-template-areas:'header_meter_value_controls']"
    );
    const faderRows = classes.filter((name) => name.includes("fader_value"));
    expect(faderRows).toHaveLength(4);
    for (const name of faderRows) {
      expect(name).toContain("has-[>[data-slot=channel-strip-fader]]");
    }
  });

  it("exposes its state to custom parts", () => {
    render(StripHost, { solo: true, withProbe: true });
    expect(screen.getByText("soloed")).toBeInTheDocument();
  });

  it("clears data-clipping when a clipping meter is removed", async () => {
    const { container, rerender } = render(StripHost, {
      withClippingMeter: true,
    });
    const root = container.querySelector("[data-slot='channel-strip']");
    await waitFor(() => {
      expect(root).toHaveAttribute("data-clipping");
    });
    await rerender({ withClippingMeter: false });
    await waitFor(() => {
      expect(root).not.toHaveAttribute("data-clipping");
    });
  });
});
