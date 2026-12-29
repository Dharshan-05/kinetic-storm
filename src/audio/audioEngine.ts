import type { GameSettings } from '../types/game';

/**
 * Procedural Web Audio synthesizer for KINETIC STORM (G0998).
 * Generates ambient music bed, twin motor hums, storm wind noise,
 * dial clicks, mirror clanks, gust warnings, and victory/defeat cues.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private motorAOsc: OscillatorNode | null = null;
  private motorBOsc: OscillatorNode | null = null;
  private motorAGain: GainNode | null = null;
  private motorBGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;

  private initialized = false;
  private lastTickTime = 0;

  private settings: GameSettings = {
    muted: false,
    masterVolume: 0.7,
    musicVolume: 0.45,
    sfxVolume: 0.8,
    sensitivity: 1.0,
    reducedMotion: false,
    showParticles: true,
    screenShake: true,
  };

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      this.masterGain = ctx.createGain();
      this.musicGain = ctx.createGain();
      this.sfxGain = ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(ctx.destination);

      // Ambient dark sci-fi synth drone (music bed)
      this.droneOsc1 = ctx.createOscillator();
      this.droneOsc2 = ctx.createOscillator();
      const droneFilter = ctx.createBiquadFilter();
      const droneGain = ctx.createGain();

      this.droneOsc1.type = 'sawtooth';
      this.droneOsc1.frequency.value = 55; // A1
      this.droneOsc2.type = 'triangle';
      this.droneOsc2.frequency.value = 82.41; // E2
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 180;
      droneGain.gain.value = 0.08;

      this.droneOsc1.connect(droneFilter);
      this.droneOsc2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(this.musicGain);

      this.droneOsc1.start();
      this.droneOsc2.start();

      // Continuous filtered white noise for storm wind ambience
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 340;
      this.windFilter.Q.value = 1.4;

      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0.02;

      windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.sfxGain);
      windSource.start();

      // Twin motor hum oscillators
      this.motorAOsc = ctx.createOscillator();
      this.motorBOsc = ctx.createOscillator();
      this.motorAGain = ctx.createGain();
      this.motorBGain = ctx.createGain();

      this.motorAOsc.type = 'sine';
      this.motorBOsc.type = 'triangle';
      this.motorAOsc.frequency.value = 120;
      this.motorBOsc.frequency.value = 108;
      this.motorAGain.gain.value = 0;
      this.motorBGain.gain.value = 0;

      this.motorAOsc.connect(this.motorAGain);
      this.motorBOsc.connect(this.motorBGain);
      this.motorAGain.connect(this.sfxGain);
      this.motorBGain.connect(this.sfxGain);

      this.motorAOsc.start();
      this.motorBOsc.start();

      this.initialized = true;
      this.applySettings(this.settings);
    } catch {
      // Silently ignore audio errors in restricted headless environments
    }
  }

  public applySettings(settings: GameSettings): void {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
  }

  public updateTelemetry(active: boolean, wind: number, rpmA: number, rpmB: number): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.motorAOsc || !this.motorBOsc || !this.motorAGain || !this.motorBGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const wNorm = Math.max(0, Math.min(1, wind / 100));

    if (!active) {
      this.windGain.gain.setTargetAtTime(0.025, now, 0.2);
      this.windFilter.frequency.setTargetAtTime(280, now, 0.2);
      this.motorAGain.gain.setTargetAtTime(0, now, 0.15);
      this.motorBGain.gain.setTargetAtTime(0, now, 0.15);
      return;
    }

    this.windGain.gain.setTargetAtTime(0.02 + wNorm * 0.09, now, 0.1);
    this.windFilter.frequency.setTargetAtTime(260 + wNorm * 580, now, 0.1);
    this.motorAOsc.frequency.setTargetAtTime(85 + (rpmA / 5200) * 140, now, 0.08);
    this.motorBOsc.frequency.setTargetAtTime(78 + (rpmB / 5200) * 130, now, 0.08);
    this.motorAGain.gain.setTargetAtTime(0.025 + (rpmA / 5200) * 0.025, now, 0.1);
    this.motorBGain.gain.setTargetAtTime(0.022 + (rpmB / 5200) * 0.022, now, 0.1);
  }

  public playDialTick(normalized: number): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastTickTime < 0.045) return;
    this.lastTickTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260 + normalized * 220, now);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  public playMirrorToggle(which: 'A' | 'B'): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    const base = which === 'A' ? 320 : 250;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playSurge(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.48);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playWarning(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((delay) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now + delay);
      osc.frequency.setValueAtTime(420, now + delay + 0.07);
      gain.gain.setValueAtTime(0.065, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.15);
    });
  }

  public playStageUp(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(0.09, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.34);
    });
  }

  public playVictory(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.11, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.55);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.58);
    });
  }

  public playDefeat(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [300, 230, 165, 110].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.08, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.36);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.38);
    });
  }

  public playClick(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.05);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }
}

export const audioEngine = new AudioEngine();
