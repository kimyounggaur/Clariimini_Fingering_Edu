import { afterEach, describe, expect, it, vi } from "vitest";

import { ClariminiSynth } from "../../src/audio/clariminiSynth";
import { getPitchById } from "../../src/data/noteCatalog";

class FakeAudioParam {
  value = 0;

  setValueAtTime(value: number): this {
    this.value = value;
    return this;
  }

  cancelScheduledValues(): this {
    return this;
  }

  exponentialRampToValueAtTime(value: number): this {
    this.value = value;
    return this;
  }

  linearRampToValueAtTime(value: number): this {
    this.value = value;
    return this;
  }
}

class FakeAudioNode {
  disconnected = false;

  connect(): this {
    return this;
  }

  disconnect(): void {
    this.disconnected = true;
  }
}

class FakeOscillator extends FakeAudioNode {
  frequency = new FakeAudioParam();
  type: OscillatorType = "sine";
  started = false;
  stopped = false;
  onended: (() => void) | null = null;

  start(): void {
    this.started = true;
  }

  stop(): void {
    this.stopped = true;
    this.onended?.();
  }
}

class FakeGain extends FakeAudioNode {
  gain = new FakeAudioParam();
}

class FakeFilter extends FakeAudioNode {
  frequency = new FakeAudioParam();
  Q = new FakeAudioParam();
  type: BiquadFilterType = "lowpass";
}

class FakeAudioContext {
  state: AudioContextState = "running";
  currentTime = 1;
  destination = new FakeAudioNode();
  oscillators: FakeOscillator[] = [];
  closed = false;

  createOscillator(): FakeOscillator {
    const oscillator = new FakeOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }

  createGain(): FakeGain {
    return new FakeGain();
  }

  createBiquadFilter(): FakeFilter {
    return new FakeFilter();
  }

  async resume(): Promise<void> {
    this.state = "running";
  }

  async close(): Promise<void> {
    this.closed = true;
    this.state = "closed";
  }
}

function makeSynth(context: FakeAudioContext): ClariminiSynth {
  return new ClariminiSynth(() => context as unknown as AudioContext);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("ClariminiSynth input owner", () => {
  it("소리가 꺼져 있으면 AudioContext를 만들지 않는다", async () => {
    const factory = vi.fn(() => new FakeAudioContext() as unknown as AudioContext);
    const synth = new ClariminiSynth(factory);

    await synth.start(getPitchById("C4"), "pointer:1");

    expect(factory).not.toHaveBeenCalled();
    expect(synth.owner).toBeUndefined();
  });

  it("마지막 입력이 voice를 소유하고 오래된 pointerup은 최신 voice를 끄지 못한다", async () => {
    const context = new FakeAudioContext();
    const synth = makeSynth(context);
    synth.setEnabled(true);

    await synth.start(getPitchById("C4"), "pointer:1");
    const first = context.oscillators[0];
    expect(first.frequency.value).toBe(261.63);
    expect(synth.owner).toBe("pointer:1");

    await synth.start(getPitchById("D4"), "pointer:2");
    const second = context.oscillators[1];
    expect(first.stopped).toBe(true);
    expect(second.frequency.value).toBe(293.66);
    expect(synth.owner).toBe("pointer:2");

    expect(synth.stop("pointer:1")).toBe(false);
    expect(second.stopped).toBe(false);
    expect(synth.owner).toBe("pointer:2");

    expect(synth.stop("pointer:2")).toBe(true);
    expect(second.stopped).toBe(true);
    expect(synth.owner).toBeUndefined();
  });

  it("오래된 keyup은 one-shot guard를 통과하지 않아 최신 key voice를 바꾸지 않는다", async () => {
    const context = new FakeAudioContext();
    const synth = makeSynth(context);
    synth.setEnabled(true);

    const firstOwner = "key:low:Digit1:low-c4";
    const latestOwner = "key:low:Digit2:low-d4";
    await synth.start(getPitchById("C4"), firstOwner);
    await synth.start(getPitchById("D4"), latestOwner);

    const releasedCurrentOwner = synth.stop(firstOwner);
    if (releasedCurrentOwner) {
      await synth.playOneShot(getPitchById("C4"), "key-tap:Digit1:0", 430);
    }

    expect(releasedCurrentOwner).toBe(false);
    expect(context.oscillators).toHaveLength(2);
    expect(context.oscillators[1].stopped).toBe(false);
    expect(synth.owner).toBe(latestOwner);
  });

  it("one-shot 종료, sound off와 dispose에서 모든 voice를 정리한다", async () => {
    vi.useFakeTimers();
    const context = new FakeAudioContext();
    const synth = makeSynth(context);
    synth.setEnabled(true);

    const oneShot = synth.playOneShot(getPitchById("E4"), "click:3", 400);
    await oneShot;
    expect(synth.owner).toBe("click:3");

    await vi.advanceTimersByTimeAsync(400);
    expect(context.oscillators[0].stopped).toBe(true);
    expect(synth.owner).toBeUndefined();

    await synth.start(getPitchById("F4"), "key:4");
    synth.setEnabled(false);
    expect(context.oscillators[1].stopped).toBe(true);

    synth.setEnabled(true);
    await synth.start(getPitchById("G4"), "key:5");
    synth.dispose();
    expect(context.oscillators[2].stopped).toBe(true);
    expect(context.closed).toBe(true);
  });

  it("사용자 제스처에서 AudioContext를 미리 깨울 수 있다", async () => {
    const context = new FakeAudioContext();
    context.state = "suspended";
    const synth = makeSynth(context);

    expect(await synth.unlock()).toBe(false);

    synth.setEnabled(true);
    await expect(synth.unlock()).resolves.toBe(true);
    expect(context.state).toBe("running");
  });
});
