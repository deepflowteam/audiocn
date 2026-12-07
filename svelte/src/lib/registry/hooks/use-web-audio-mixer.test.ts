// Upstream has no hook test for useWebAudioMixer (its demos cover it). These
// check that the Svelte hook builds, updates and tears down the graph.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeAudioContext, fakeParam } from "../../../test/fake-audio.js";
import { createProps, renderHook } from "./__tests__/render-hook.svelte.js";
import { useMixer } from "./use-mixer.svelte.js";
import { useWebAudioMixer } from "./use-web-audio-mixer.svelte.js";
import type { WebAudioMixerOptions } from "./use-web-audio-mixer.svelte.js";

const fakeNode = () => ({ connect: vi.fn(), disconnect: vi.fn() });

const setup = () => {
  const audio = createFakeAudioContext();
  const panners: { pan: ReturnType<typeof fakeParam> }[] = [];
  Object.assign(audio.fake, {
    createDynamicsCompressor: () => ({
      ...fakeNode(),
      attack: fakeParam(),
      knee: fakeParam(),
      ratio: fakeParam(),
      release: fakeParam(),
      threshold: fakeParam(),
    }),
    createStereoPanner: () => {
      const panner = { ...fakeNode(), pan: fakeParam(0) };
      panners.push(panner);
      return panner;
    },
  });
  return { audio, panners };
};

describe("useWebAudioMixer", () => {
  beforeEach(() => {
    vi.stubGlobal("MediaStream", class {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds a strip per input, follows the mixer and tears down", () => {
    const { audio, panners } = setup();
    const mic = new MediaStream();
    const options = createProps<WebAudioMixerOptions>({ inputs: { mic } });
    const { result, unmount } = renderHook(
      () => {
        const mixer = useMixer(() => ({
          channels: [{ id: "mic" }, { id: "music" }],
        }));
        const graph = useWebAudioMixer(
          () => mixer,
          () => options.current
        );
        return { graph, mixer };
      },
      { context: audio.context }
    );
    const { graph, mixer } = result;
    expect(graph.context).toBe(audio.context);
    expect(graph.output).toEqual({ id: "destination" });
    expect(Object.keys(graph.meters)).toEqual(["mic", "music"]);
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledTimes(1);
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledWith(mic);
    expect(panners).toHaveLength(1);

    mixer.setPan("mic", -0.5);
    // The mixer's state reaches the graph on the next flush.
    options.current = { inputs: { mic } };
    expect(panners[0]?.pan.setTargetAtTime).toHaveBeenLastCalledWith(
      -0.5,
      0,
      0.005
    );
    // Same inputs: no rebuild.
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledTimes(1);

    const music = new MediaStream();
    options.current = { inputs: { mic, music } };
    expect(audio.fake.createMediaStreamSource).toHaveBeenCalledTimes(2);

    const source = audio.fake.createMediaStreamSource.mock.results[0]?.value;
    unmount();
    expect(source.disconnect).toHaveBeenCalled();
    expect(graph.context).toBeNull();
  });

  it("builds nothing while disabled", () => {
    const { audio } = setup();
    const { result } = renderHook(
      () => {
        const mixer = useMixer(() => ({ channels: [{ id: "mic" }] }));
        return useWebAudioMixer(
          () => mixer,
          () => ({ enabled: false, inputs: { mic: new MediaStream() } })
        );
      },
      { context: audio.context }
    );
    expect(result.context).toBeNull();
    expect(result.destination).toBeNull();
    expect(audio.fake.createMediaStreamSource).not.toHaveBeenCalled();
  });
});
