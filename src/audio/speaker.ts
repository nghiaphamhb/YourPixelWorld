/** Phát tiếng ra loa bằng Web Audio. Lúc nào kêu tiếng gì thì `cues.ts` quyết định. */
import { CHANNELS, type Channel, type SoundSettings } from '../storage/sound.ts';
import type { Cue } from './cues.ts';
import { RATE } from './synth.ts';
import type { PlaceId, VoiceId } from './voices.ts';
import type { SoundKey, SoundReply } from './worker.ts';

/** Cùng một tiếng thì cách nhau ít nhất chừng này giây, kẻo chém trúng cả đàn là dội lên một cục. */
const GAPS: Partial<Record<VoiceId, number>> = { hit: 0.06, swing: 0.07, hurt: 0.12, block: 0.1, pickup: 0.14, roar: 0.5, bell: 0.4, thunder: 0.25, rise: 2, fail: 1, scan: 0.3 };
const SHORTEST_GAP = 0.04;
/** Nhiều tiếng cùng lúc quá thì bỏ tiếng mới. */
const MOST_VOICES = 24;
/** Tiếng nền đổi dần trong chừng này giây; nhạc tắt dần khi đứng dậy. */
const CROSSFADE = 2.5;
const TUNE_FADE = 1.5;
/** Cao thấp xê dịch một chút, để chém liền tay không nghe như máy. */
const WOBBLE = 0.06;

interface Playing {
  node: AudioBufferSourceNode;
  level: GainNode;
}

/** Tai nghe theo cấp số nhân, nên thanh kéo phải bình phương thì mới thấy đều tay. */
const loudnessOf = (percent: number) => (percent / 100) ** 2 * 1.25;

export class Speaker {
  private settings: SoundSettings;
  private audio: AudioContext | undefined;
  private worker: Worker | undefined;
  private master: GainNode | undefined;
  private readonly channels = new Map<Channel, GainNode>();
  private readonly buffers = new Map<SoundKey, AudioBuffer>();
  private readonly asked = new Set<SoundKey>();
  private readonly playedAt = new Map<VoiceId, number>();
  private voices = 0;
  private place: PlaceId | undefined;
  private bed: Playing | undefined;
  private tune: Playing | undefined;

  constructor(settings: SoundSettings) {
    this.settings = { ...settings };
    // Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm vào trang; điện thoại thì có khi tự ngắt giữa chừng, nên lần chạm nào cũng hỏi lại.
    for (const kind of ['pointerup', 'keydown', 'click'] as const) window.addEventListener(kind, () => this.wake(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => void (document.hidden ? this.audio?.suspend() : this.wake()));
    if (navigator.userActivation?.hasBeenActive) this.wake();
  }

  /** Đang phát được tiếng. */
  get running(): boolean {
    return this.settings.on && this.audio?.state === 'running';
  }

  /** Bật tắt, to nhỏ. */
  tuneTo(settings: SoundSettings): void {
    this.settings = { ...settings };
    this.applyLevels();
    if (settings.on) return this.wake();
    // Tắt hẳn thì cho bộ phát nghỉ luôn, đợi một nhịp để tiếng kịp nhỏ dần.
    setTimeout(() => void (this.settings.on || this.audio?.suspend()), 200);
  }

  play({ voice, rate = 1, gain = 1 }: Cue, pan = 0): void {
    const { audio } = this;
    const buffer = this.buffers.get(voice);
    if (!audio || !buffer || !this.running || this.voices >= MOST_VOICES || gain < 0.02) return;
    const now = audio.currentTime;
    if (now - (this.playedAt.get(voice) ?? -9) < (GAPS[voice] ?? SHORTEST_GAP)) return;
    this.playedAt.set(voice, now);
    const node = audio.createBufferSource(), level = audio.createGain(), side = audio.createStereoPanner();
    node.buffer = buffer;
    node.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * WOBBLE);
    level.gain.value = gain;
    side.pan.value = pan;
    node.connect(level).connect(side).connect(this.channels.get('effects')!);
    this.voices++;
    node.onended = () => void this.voices--;
    node.start();
  }

  /** Đổi tiếng nền. Tiếng chưa tính xong thì chờ, tính xong là tự vào. */
  setPlace(place: PlaceId | undefined): void {
    if (place === this.place) return;
    this.place = place;
    this.startBed();
  }

  /** Nổi nhạc từ đầu khúc. */
  startTune(): void {
    const buffer = this.ask('melody');
    if (!buffer || !this.running || this.tune) return;
    const tune = this.begin(buffer, 'music', false, 0.05);
    this.tune = tune;
    tune.node.onended = () => {
      if (this.tune === tune) this.tune = undefined;
    };
  }

  stopTune(): void {
    if (this.tune) this.fade(this.tune, TUNE_FADE);
    this.tune = undefined;
  }

  private wake(): void {
    if (!this.settings.on || document.hidden) return;
    if (!this.audio) this.open();
    if (this.audio!.state !== 'running') void this.audio!.resume().catch(() => {});
  }

  private open(): void {
    const audio = new AudioContext();
    this.audio = audio;
    this.master = audio.createGain();
    // Nhiều tiếng dồn vào một lúc thì ép xuống, khỏi vỡ tiếng.
    const guard = audio.createDynamicsCompressor();
    guard.threshold.value = -6;
    guard.ratio.value = 12;
    guard.attack.value = 0.002;
    this.master.connect(guard).connect(audio.destination);
    for (const channel of CHANNELS) {
      const node = audio.createGain();
      node.connect(this.master);
      this.channels.set(channel, node);
    }
    this.applyLevels();
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }: MessageEvent<SoundReply>) => this.receive(data);
    this.worker.onerror = (e) => console.error('Luồng tính tiếng bị lỗi:', e.message);
    // Tiếng hay dùng nhất tính trước. Tiếng nền và nhạc thì lúc cần mới tính.
    for (const voice of ['click', 'swing', 'hit', 'block', 'hurt', 'dodge', 'pickup', 'roar', 'parry', 'scan', 'bell', 'fail', 'rise', 'thunder'] satisfies VoiceId[]) this.ask(voice);
    this.startBed();
    this.ask('melody');
  }

  private receive({ key, sound }: SoundReply): void {
    const buffer = this.audio!.createBuffer(2, sound[0].length, RATE);
    sound.forEach((channel, i) => buffer.copyToChannel(channel, i));
    this.buffers.set(key, buffer);
    if (key === this.place) this.startBed();
  }

  private ask(key: SoundKey): AudioBuffer | undefined {
    if (this.worker && !this.asked.has(key)) {
      this.asked.add(key);
      this.worker.postMessage(key);
    }
    return this.buffers.get(key);
  }

  private startBed(): void {
    if (!this.audio) return;
    const buffer = this.place && this.ask(this.place);
    if (this.place && !buffer) return;
    if (this.bed) this.fade(this.bed, CROSSFADE);
    this.bed = buffer && this.begin(buffer, 'places', true, CROSSFADE);
  }

  private begin(buffer: AudioBuffer, channel: Channel, loop: boolean, rise: number): Playing {
    const audio = this.audio!;
    const node = audio.createBufferSource(), level = audio.createGain();
    node.buffer = buffer;
    node.loop = loop;
    level.gain.setValueAtTime(0, audio.currentTime);
    level.gain.linearRampToValueAtTime(1, audio.currentTime + rise);
    node.connect(level).connect(this.channels.get(channel)!);
    node.start();
    return { node, level };
  }

  private fade({ node, level }: Playing, seconds: number): void {
    const now = this.audio!.currentTime;
    // Đang to dần mà huỷ ngang thì độ to nhảy về 0, nên phải ghim chỗ đang đứng trước.
    const held = level.gain.value;
    level.gain.cancelScheduledValues(now);
    level.gain.setValueAtTime(held, now);
    level.gain.setTargetAtTime(0, now, seconds / 4);
    node.stop(now + seconds * 1.5);
  }

  private applyLevels(): void {
    const { audio, settings } = this;
    if (!audio) return;
    this.master!.gain.setTargetAtTime(settings.on ? 1 : 0, audio.currentTime, 0.03);
    for (const channel of CHANNELS) this.channels.get(channel)!.gain.setTargetAtTime(loudnessOf(settings[channel]), audio.currentTime, 0.03);
  }
}
