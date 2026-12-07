// Ported from test/pan-control-knob.test.tsx.
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import DisabledHost from "./__tests__/disabled-host.svelte";
import PanControlKnob from "./pan-control-knob.svelte";

describe("PanControlKnob", () => {
  it("names the dial and describes its range and centre", () => {
    render(PanControlKnob);
    const dial = screen.getByRole("slider", { name: "Pan" });
    expect(dial).toHaveAttribute("tabindex", "0");
    expect(dial).toHaveAttribute("aria-valuemin", "-1");
    expect(dial).toHaveAttribute("aria-valuemax", "1");
    expect(dial).toHaveAttribute("aria-valuenow", "0");
    expect(dial).toHaveAttribute("aria-valuetext", "Center");
    expect(screen.getByText("C")).toBeInTheDocument();
  });

  it("describes keyboard changes in words and resets to centre", async () => {
    render(PanControlKnob);
    const dial = screen.getByRole("slider", { name: "Pan" });
    await fireEvent.keyDown(dial, { key: "ArrowLeft" });
    expect(dial).toHaveAttribute("aria-valuetext", "5% left");
    await fireEvent.keyDown(dial, { key: "PageDown" });
    expect(dial).toHaveAttribute("aria-valuetext", "30% left");
    expect(screen.getByText("L30")).toBeInTheDocument();
    await fireEvent.keyDown(dial, { key: "PageUp" });
    expect(dial).toHaveAttribute("aria-valuetext", "5% left");
    await fireEvent.keyDown(dial, { key: "ArrowRight", shiftKey: true });
    expect(dial).toHaveAttribute("aria-valuetext", "20% right");
    await fireEvent.keyDown(dial, { key: "Home" });
    expect(dial).toHaveAttribute("aria-valuenow", "-1");
    expect(dial).toHaveAttribute("aria-valuetext", "100% left");
    await fireEvent.keyDown(dial, { key: "End" });
    expect(dial).toHaveAttribute("aria-valuenow", "1");
    expect(dial).toHaveAttribute("aria-valuetext", "100% right");
    await fireEvent.dblClick(dial);
    expect(dial).toHaveAttribute("aria-valuetext", "Center");
  });

  it("supports value entry by keyboard and restores focus", async () => {
    render(PanControlKnob);
    const dial = screen.getByRole("slider", { name: "Pan" });
    await fireEvent.keyDown(dial, { key: "Enter" });
    const input = screen.getByRole("textbox", { name: "Value" });
    expect(input).toHaveFocus();
    await fireEvent.input(input, { target: { value: "L30" } });
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(dial).toHaveAttribute("aria-valuenow", "-0.3");
    expect(dial).toHaveAttribute("aria-valuetext", "30% left");
    expect(dial).toHaveFocus();

    await fireEvent.keyDown(dial, { key: "Enter" });
    const editor = screen.getByRole("textbox", { name: "Value" });
    await fireEvent.input(editor, { target: { value: "R30" } });
    await fireEvent.keyDown(editor, { key: "Escape" });
    expect(dial).toHaveAttribute("aria-valuenow", "-0.3");
    expect(dial).toHaveFocus();
  });

  it("removes the disabled dial from the tab order and blocks input", async () => {
    render(DisabledHost);
    const dial = screen.getByRole("slider", { name: "Pan" });
    expect(dial).toHaveAttribute("aria-disabled", "true");
    expect(dial).toHaveAttribute("tabindex", "-1");
    await fireEvent.keyDown(dial, { key: "ArrowRight" });
    await fireEvent.keyDown(dial, { key: "Enter" });
    expect(dial).toHaveAttribute("aria-valuenow", "0");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
