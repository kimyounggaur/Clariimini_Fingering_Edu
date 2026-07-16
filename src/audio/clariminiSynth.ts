export interface PlayablePitch {
  readonly frequencyHz: number;
}

export type AudioContextFactory = () => AudioContext;

interface ActiveVoice {
  owner: string;
  oscillator: OscillatorNode;
  gainNode: GainNode;
  filterNode?: BiquadFilterNode;
  stopTimer?: ReturnType<typeof setTimeout>;
}

type AudioContextScope = typeof globalThis & {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
};

const ATTACK_SECONDS = 0.016;
const RELEASE_SECONDS = 0.07;
const MASTER_GAIN = 0.12;
const SILENCE = 0.0001;

function contextConstructor(): typeof AudioContext | undefined {
  const scope = globalThis as AudioContextScope;
  return scope.AudioContext ?? scope.webkitAudioContext;
}

function setParamValue(param: AudioParam, value: number, time: number): void {
  if (typeof param.setValueAtTime === "function") {
    param.setValueAtTime(value, time);
  } else {
    param.value = value;
  }
}

function cancelParamAutomation(param: AudioParam, time: number): void {
  if (typeof param.cancelScheduledValues === "function") {
    param.cancelScheduledValues(time);
  }
}

function exponentialRamp(param: AudioParam, value: number, time: number): void {
  if (typeof param.exponentialRampToValueAtTime === "function") {
    param.exponentialRampToValueAtTime(value, time);
  } else if (typeof param.linearRampToValueAtTime === "function") {
    param.linearRampToValueAtTime(value, time);
  } else {
    param.value = value;
  }
}

/** 사용자 입력 owner 하나만 유지하는 부드러운 단선율 Web Audio 신스. */
export class ClariminiSynth {
  private readonly contextFactory?: AudioContextFactory;
  private context?: AudioContext;
  private voice?: ActiveVoice;
  private desiredOwner?: string;
  private requestGeneration = 0;
  private enabledState = false;
  private disposed = false;

  constructor(contextFactory?: AudioContextFactory) {
    this.contextFactory = contextFactory;
  }

  static isSupported(): boolean {
    return typeof contextConstructor() === "function";
  }

  isSupported(): boolean {
    return this.contextFactory !== undefined || ClariminiSynth.isSupported();
  }

  get owner(): string | undefined {
    return this.desiredOwner ?? this.voice?.owner;
  }

  get enabled(): boolean {
    return this.enabledState;
  }

  setEnabled(enabled: boolean): void {
    if (this.disposed) {
      return;
    }

    this.enabledState = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  async unlock(): Promise<boolean> {
    if (!this.enabledState || this.disposed) {
      return false;
    }

    try {
      const context = this.getOrCreateContext();
      if (context.state === "suspended" && typeof context.resume === "function") {
        await context.resume();
      }
      return context.state !== "closed";
    } catch {
      return false;
    }
  }

  async start(note: PlayablePitch, owner: string): Promise<void> {
    if (!this.enabledState || this.disposed || !owner) {
      return;
    }

    const generation = ++this.requestGeneration;
    this.desiredOwner = owner;

    if (this.voice) {
      this.releaseVoice(this.voice);
      this.voice = undefined;
    }

    let context: AudioContext;
    try {
      context = this.getOrCreateContext();
      if (context.state === "suspended" && typeof context.resume === "function") {
        await context.resume();
      }
    } catch {
      if (this.requestGeneration === generation && this.desiredOwner === owner) {
        this.desiredOwner = undefined;
      }
      return;
    }

    if (
      !this.enabledState ||
      this.disposed ||
      this.requestGeneration !== generation ||
      this.desiredOwner !== owner ||
      context.state === "closed"
    ) {
      return;
    }

    try {
      this.voice = this.createVoice(context, note.frequencyHz, owner);
    } catch {
      if (this.requestGeneration === generation && this.desiredOwner === owner) {
        this.desiredOwner = undefined;
      }
      this.voice = undefined;
    }
  }

  stop(owner?: string): boolean {
    const ownsPendingRequest = owner === undefined || this.desiredOwner === owner;
    const ownsVoice = owner === undefined || this.voice?.owner === owner;
    const releasedCurrentOwner =
      (this.desiredOwner !== undefined && ownsPendingRequest) ||
      (this.voice !== undefined && ownsVoice);

    if (!ownsPendingRequest && !ownsVoice) {
      return false;
    }

    this.requestGeneration += 1;
    if (ownsPendingRequest) {
      this.desiredOwner = undefined;
    }

    if (this.voice && ownsVoice) {
      const voice = this.voice;
      this.voice = undefined;
      this.releaseVoice(voice);
    }

    return releasedCurrentOwner;
  }

  async playOneShot(
    note: PlayablePitch,
    owner: string,
    durationMs = 420,
  ): Promise<void> {
    await this.start(note, owner);

    if (this.voice?.owner !== owner || this.desiredOwner !== owner) {
      return;
    }

    const voice = this.voice;
    voice.stopTimer = setTimeout(() => {
      this.stop(owner);
    }, Math.max(0, durationMs));
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }

    this.enabledState = false;
    this.stop();
    this.disposed = true;

    const context = this.context;
    this.context = undefined;
    if (context && context.state !== "closed" && typeof context.close === "function") {
      try {
        void context.close().catch(() => undefined);
      } catch {
        // 일부 Web Audio polyfill은 동기적으로 예외를 던진다. 시각 앱은 계속 동작해야 한다.
      }
    }
  }

  private getOrCreateContext(): AudioContext {
    if (this.context && this.context.state !== "closed") {
      return this.context;
    }

    if (this.contextFactory) {
      this.context = this.contextFactory();
      return this.context;
    }

    const Constructor = contextConstructor();
    if (!Constructor) {
      throw new Error("Web Audio is not supported");
    }

    this.context = new Constructor();
    return this.context;
  }

  private createVoice(context: AudioContext, frequencyHz: number, owner: string): ActiveVoice {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    const filterNode =
      typeof context.createBiquadFilter === "function" ? context.createBiquadFilter() : undefined;
    const now = context.currentTime;

    oscillator.type = "triangle";
    setParamValue(oscillator.frequency, frequencyHz, now);

    setParamValue(gainNode.gain, SILENCE, now);
    exponentialRamp(gainNode.gain, MASTER_GAIN, now + ATTACK_SECONDS);

    if (filterNode) {
      filterNode.type = "lowpass";
      setParamValue(filterNode.frequency, 2400, now);
      setParamValue(filterNode.Q, 0.7, now);
      oscillator.connect(filterNode);
      filterNode.connect(gainNode);
    } else {
      oscillator.connect(gainNode);
    }
    gainNode.connect(context.destination);

    const voice: ActiveVoice = { owner, oscillator, gainNode, filterNode };
    oscillator.onended = () => {
      this.disconnectVoice(voice);
    };
    oscillator.start(now);
    return voice;
  }

  private releaseVoice(voice: ActiveVoice): void {
    if (voice.stopTimer !== undefined) {
      clearTimeout(voice.stopTimer);
    }

    const now = this.context?.currentTime ?? 0;
    try {
      cancelParamAutomation(voice.gainNode.gain, now);
      const currentGain = Number.isFinite(voice.gainNode.gain.value)
        ? Math.max(voice.gainNode.gain.value, SILENCE)
        : MASTER_GAIN;
      setParamValue(voice.gainNode.gain, currentGain, now);
      exponentialRamp(voice.gainNode.gain, SILENCE, now + RELEASE_SECONDS);
      voice.oscillator.stop(now + RELEASE_SECONDS + 0.01);
    } catch {
      this.disconnectVoice(voice);
    }
  }

  private disconnectVoice(voice: ActiveVoice): void {
    try {
      voice.oscillator.disconnect();
    } catch {
      // 이미 분리된 노드는 그대로 둔다.
    }
    try {
      voice.filterNode?.disconnect();
    } catch {
      // 이미 분리된 노드는 그대로 둔다.
    }
    try {
      voice.gainNode.disconnect();
    } catch {
      // 이미 분리된 노드는 그대로 둔다.
    }
  }
}

export default ClariminiSynth;
