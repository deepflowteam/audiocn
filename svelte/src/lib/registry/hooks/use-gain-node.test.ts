// Ported from hooks/use-gain-node.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeAudioContext } from "../../../test/fake-audio.js";
import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useGainNode } from "./use-gain-node.svelte.js";
import type { UseGainNodeOptions } from "./use-gain-node.svelte.js";

const setup = () => {
  const audio = createFakeAudioContext();
  const render = (initial: UseGainNodeOptions) => {
    const props = createProps(initial);
    const view = renderHook(() => useGainNode(() => props.current), {
      context: audio.context,
    });
    return { props, ...view };
  };
  return { audio, render };
};

describe("useGainNode", () => {
  beforeEach(() => {
    // jsdom has no MediaStream; the hook only checks instanceof.
    vi.stubGlobal(
      "MediaStream",
      class {
        readonly id = "stream";
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts at its gain, then ramps later changes", () => {
    const { audio, render } = setup();
    const { props } = render({ destination: null, gain: 0 });
    const [node] = audio.gains;
    expect(node?.gain.setValueAtTime).toHaveBeenCalledWith(0, 0);
    expect(node?.gain.setTargetAtTime).not.toHaveBeenCalled();

    props.current = { destination: null, gain: 0.5 };
    expect(node?.gain.setTargetAtTime).toHaveBeenCalledWith(0.5, 0, 0.01);
  });

  it("wires a stream to the speakers and undoes it on unmount", () => {
    const { audio, render } = setup();
    const stream = new MediaStream();
    const { result, unmount } = render({ input: stream });
    const node = result.current;
    const source = audio.fake.createMediaStreamSource.mock.results[0]
      ?.value as {
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
    };
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledWith(stream);
    expect(source.connect).toHaveBeenCalledWith(node);
    expect(node?.connect).toHaveBeenCalledWith(audio.fake.destination);

    unmount();
    expect(source.disconnect).toHaveBeenCalled();
    expect(node?.disconnect).toHaveBeenCalledWith(audio.fake.destination);
  });

  it("routes nowhere with a null destination", () => {
    const { render } = setup();
    const { result } = render({ destination: null });
    expect(result.current?.connect).not.toHaveBeenCalled();
  });

  // Upstream's "disconnects on an Activity hide and reconnects on show" has
  // no Svelte counterpart: Svelte has no <Activity>. Re-routing covers the
  // same cleanup-then-reconnect path.
  it("moves to a new destination, disconnecting the old one", () => {
    const { audio, render } = setup();
    const { props, result } = render({ gain: 0.25 });
    const node = result.current;
    const bus = { connect: vi.fn(), disconnect: vi.fn() };
    props.current = { destination: bus as unknown as AudioNode, gain: 0.25 };
    expect(node?.disconnect).toHaveBeenCalledWith(audio.fake.destination);
    expect(node?.connect).toHaveBeenLastCalledWith(bus);
    expect(node?.connect).toHaveBeenCalledTimes(2);
    // An unrelated change doesn't re-ramp or re-route.
    expect(node?.gain.setTargetAtTime).not.toHaveBeenCalled();
  });
});
