// Ported from the AudioDeviceSelect cases in components/ui/controls.test.tsx.
import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";

import AudioDeviceSelect from "./audio-device-select.svelte";

describe("AudioDeviceSelect", () => {
  it("shows the selected device", () => {
    render(AudioDeviceSelect, {
      defaultValue: "usb",
      devices: [
        { id: "default", label: "Built-in" },
        { id: "usb", label: "USB mic" },
      ],
    });
    expect(screen.getByRole("combobox")).toHaveTextContent("USB mic");
  });

  it("keeps a disconnected device visible", () => {
    render(AudioDeviceSelect, {
      defaultValue: "gone",
      devices: [{ id: "a", label: "A" }],
    });
    expect(screen.getByRole("combobox")).toHaveTextContent(
      "Unknown device (disconnected)"
    );
    expect(screen.getByRole("combobox")).toHaveAttribute("data-missing");
  });

  it("shows None when allowed", () => {
    render(AudioDeviceSelect, {
      allowNone: true,
      devices: [],
      noneLabel: "No microphone",
    });
    expect(screen.getByRole("combobox")).toHaveTextContent("No microphone");
  });
});
