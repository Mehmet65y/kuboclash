import { Capacitor } from '@capacitor/core';
import { BlockSkinStyle } from '../systems/themes';

export type MusicMode = 'off' | 'calm' | 'versus';

export interface SkinSfxProfile {
  label: string;
  primaryWave: OscillatorType;
  primaryStartHz: number;
  primaryEndHz: number;
  primaryDuration: number;
  primaryGain: number;
  overtoneWave: OscillatorType;
  overtoneStartHz: number;
  overtoneEndHz: number;
  overtoneDelay: number;
  overtoneGain: number;
}

export const SKIN_PLACEMENT_SFX: Record<BlockSkinStyle, SkinSfxProfile> = {
  classic: {
    label: 'Oyuncak Tokmağı',
    primaryWave: 'triangle',
    primaryStartHz: 240,
    primaryEndHz: 145,
    primaryDuration: 0.08,
    primaryGain: 0.13,
    overtoneWave: 'sine',
    overtoneStartHz: 540,
    overtoneEndHz: 460,
    overtoneDelay: 0.01,
    overtoneGain: 0.06,
  },
  crystal: {
    label: 'Kristal Çanı',
    primaryWave: 'sine',
    primaryStartHz: 1180,
    primaryEndHz: 1460,
    primaryDuration: 0.12,
    primaryGain: 0.11,
    overtoneWave: 'sine',
    overtoneStartHz: 1760,
    overtoneEndHz: 1920,
    overtoneDelay: 0.014,
    overtoneGain: 0.07,
  },
  pixel: {
    label: '8-Bit Atari',
    primaryWave: 'square',
    primaryStartHz: 330,
    primaryEndHz: 660,
    primaryDuration: 0.055,
    primaryGain: 0.07,
    overtoneWave: 'square',
    overtoneStartHz: 660,
    overtoneEndHz: 880,
    overtoneDelay: 0.032,
    overtoneGain: 0.05,
  },
  emerald: {
    label: 'Zümrüt Tınısı',
    primaryWave: 'sine',
    primaryStartHz: 880,
    primaryEndHz: 1046,
    primaryDuration: 0.11,
    primaryGain: 0.1,
    overtoneWave: 'triangle',
    overtoneStartHz: 440,
    overtoneEndHz: 330,
    overtoneDelay: 0.012,
    overtoneGain: 0.08,
  },
  magma: {
    label: 'Magma Vuruşu',
    primaryWave: 'sawtooth',
    primaryStartHz: 120,
    primaryEndHz: 48,
    primaryDuration: 0.13,
    primaryGain: 0.11,
    overtoneWave: 'triangle',
    overtoneStartHz: 190,
    overtoneEndHz: 85,
    overtoneDelay: 0.015,
    overtoneGain: 0.09,
  },
  gold: {
    label: 'Altın Şıngırtısı',
    primaryWave: 'triangle',
    primaryStartHz: 987,
    primaryEndHz: 1174,
    primaryDuration: 0.12,
    primaryGain: 0.11,
    overtoneWave: 'sine',
    overtoneStartHz: 1975,
    overtoneEndHz: 1850,
    overtoneDelay: 0.01,
    overtoneGain: 0.07,
  },
  galaxy: {
    label: 'Nebula Parıltısı',
    primaryWave: 'sine',
    primaryStartHz: 480,
    primaryEndHz: 920,
    primaryDuration: 0.13,
    primaryGain: 0.1,
    overtoneWave: 'sine',
    overtoneStartHz: 1320,
    overtoneEndHz: 880,
    overtoneDelay: 0.02,
    overtoneGain: 0.06,
  },
  candy: {
    label: 'Jöle Sekişi',
    primaryWave: 'sine',
    primaryStartHz: 290,
    primaryEndHz: 540,
    primaryDuration: 0.11,
    primaryGain: 0.13,
    overtoneWave: 'triangle',
    overtoneStartHz: 520,
    overtoneEndHz: 410,
    overtoneDelay: 0.025,
    overtoneGain: 0.08,
  },
  wood: {
    label: 'Ahşap Tıkırtısı',
    primaryWave: 'triangle',
    primaryStartHz: 375,
    primaryEndHz: 265,
    primaryDuration: 0.075,
    primaryGain: 0.15,
    overtoneWave: 'sine',
    overtoneStartHz: 750,
    overtoneEndHz: 610,
    overtoneDelay: 0.008,
    overtoneGain: 0.08,
  },
  cyber: {
    label: 'Devre Çıtırtısı',
    primaryWave: 'square',
    primaryStartHz: 880,
    primaryEndHz: 440,
    primaryDuration: 0.05,
    primaryGain: 0.065,
    overtoneWave: 'sine',
    overtoneStartHz: 1480,
    overtoneEndHz: 1780,
    overtoneDelay: 0.018,
    overtoneGain: 0.075,
  },
  sakura: {
    label: 'Porselen Çınlaması',
    primaryWave: 'sine',
    primaryStartHz: 1320,
    primaryEndHz: 1240,
    primaryDuration: 0.12,
    primaryGain: 0.095,
    overtoneWave: 'triangle',
    overtoneStartHz: 523,
    overtoneEndHz: 460,
    overtoneDelay: 0.015,
    overtoneGain: 0.065,
  },
  pearl: {
    label: 'İnci Damlası',
    primaryWave: 'sine',
    primaryStartHz: 660,
    primaryEndHz: 880,
    primaryDuration: 0.12,
    primaryGain: 0.1,
    overtoneWave: 'sine',
    overtoneStartHz: 990,
    overtoneEndHz: 1180,
    overtoneDelay: 0.02,
    overtoneGain: 0.065,
  },
  amber: {
    label: 'Kehribar Tıkı',
    primaryWave: 'triangle',
    primaryStartHz: 485,
    primaryEndHz: 385,
    primaryDuration: 0.09,
    primaryGain: 0.13,
    overtoneWave: 'sine',
    overtoneStartHz: 960,
    overtoneEndHz: 1080,
    overtoneDelay: 0.01,
    overtoneGain: 0.06,
  },
  obsidian: {
    label: 'Rünik Bazalt',
    primaryWave: 'sawtooth',
    primaryStartHz: 110,
    primaryEndHz: 55,
    primaryDuration: 0.14,
    primaryGain: 0.1,
    overtoneWave: 'sine',
    overtoneStartHz: 330,
    overtoneEndHz: 247,
    overtoneDelay: 0.02,
    overtoneGain: 0.085,
  },
  starlight: {
    label: 'Yıldız Arpı',
    primaryWave: 'sine',
    primaryStartHz: 1046,
    primaryEndHz: 1568,
    primaryDuration: 0.14,
    primaryGain: 0.11,
    overtoneWave: 'triangle',
    overtoneStartHz: 2093,
    overtoneEndHz: 2349,
    overtoneDelay: 0.016,
    overtoneGain: 0.065,
  },
  titanium: {
    label: 'Dövme Örs',
    primaryWave: 'triangle',
    primaryStartHz: 520,
    primaryEndHz: 260,
    primaryDuration: 0.11,
    primaryGain: 0.13,
    overtoneWave: 'sine',
    overtoneStartHz: 1480,
    overtoneEndHz: 1320,
    overtoneDelay: 0.008,
    overtoneGain: 0.08,
  },
};

function loadSavedVolume(key: string, fallback: number): number {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function saveVolume(key: string, value: number): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(Math.max(0, Math.min(1, value))));
  } catch {
    // Ignore storage errors
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public enabled = true;
  public musicEnabled = true;
  public sfxVolume = loadSavedVolume('kuboclash_sfx_vol_v1', 0.9);
  public musicVolume = loadSavedVolume('kuboclash_music_vol_v1', 0.8);

  private musicMode: MusicMode = 'off';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private isBackgrounded = false;
  private lifecycleBound = false;
  private unlockBound = false;

  constructor() {
    this.bindLifecycle();
    this.bindFirstGestureUnlock();
  }

  private bindFirstGestureUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const onFirstGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', onFirstGesture, true);
        window.removeEventListener('touchstart', onFirstGesture, true);
        window.removeEventListener('keydown', onFirstGesture, true);
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true, capture: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true, capture: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, capture: true });
  }

  private bindLifecycle() {
    if (this.lifecycleBound || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.suspendForBackground();
      } else {
        this.resumeFromBackground();
      }
    });

    if (Capacitor.isNativePlatform()) {
      void import('@capacitor/app')
        .then(({ App }) => {
          void App.addListener('appStateChange', ({ isActive }) => {
            if (isActive) {
              this.resumeFromBackground();
            } else {
              this.suspendForBackground();
            }
          });
        })
        .catch(() => {});
    }
  }

  public unlock() {
    if (!this.enabled && !this.musicEnabled) return;
    const ctx = this.ensureContext(!this.enabled);
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  public suspendForBackground() {
    this.isBackgrounded = true;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  public resumeFromBackground() {
    this.isBackgrounded = false;
    if (this.ctx && this.ctx.state === 'suspended' && (this.enabled || this.musicEnabled)) {
      void this.ctx.resume().catch(() => {});
    }
    if (this.musicMode !== 'off' && this.musicEnabled && this.musicTimer === null && typeof window !== 'undefined') {
      const intervalMs = this.musicMode === 'versus' ? 240 : 460;
      this.musicTimer = window.setInterval(() => {
        this.tickMusic();
      }, intervalMs);
    }
  }

  private ensureContext(requireMusic = false): AudioContext | null {
    if (this.isBackgrounded) return null;
    if (requireMusic ? !this.musicEnabled : !this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        this.ctx = null;
        return null;
      }
      try {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-12, this.ctx.currentTime);
        comp.knee.setValueAtTime(8, this.ctx.currentTime);
        comp.ratio.setValueAtTime(6, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.002, this.ctx.currentTime);
        comp.release.setValueAtTime(0.14, this.ctx.currentTime);
        comp.connect(this.ctx.destination);
        this.masterLimiter = comp;
        const sfx = this.ctx.createGain();
        sfx.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        sfx.connect(comp);
        this.sfxGain = sfx;

        const music = this.ctx.createGain();
        music.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
        music.connect(comp);
        this.musicGain = music;
      } catch {
        this.masterLimiter = null;
        this.sfxGain = null;
        this.musicGain = null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.sfxGain ?? this.masterLimiter ?? ctx.destination;
  }

  private getMusicOutputNode(ctx: AudioContext): AudioNode {
    return this.musicGain ?? this.masterLimiter ?? ctx.destination;
  }

  public setSfxVolume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this.sfxVolume = clamped;
    saveVolume('kuboclash_sfx_vol_v1', clamped);
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
  }

  public setMusicVolume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this.musicVolume = clamped;
    saveVolume('kuboclash_music_vol_v1', clamped);
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(clamped, this.ctx.currentTime);
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playNoiseTransient(
    filterType: BiquadFilterType,
    centerHz: number,
    q: number,
    duration: number,
    gainPeak: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(centerHz, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode && (mode === 'off' || this.musicTimer !== null)) return;
    this.musicMode = mode;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (mode === 'off' || !this.musicEnabled || this.isBackgrounded || typeof window === 'undefined') return;

    this.musicStep = 0;
    const intervalMs = mode === 'versus' ? 240 : 460;
    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, intervalMs);
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
    } else if (this.musicMode !== 'off') {
      const mode = this.musicMode;
      this.musicMode = 'off';
      this.setMusicMode(mode);
    }
  }

  private tickMusic() {
    if (!this.musicEnabled || this.musicMode === 'off') return;
    const ctx = this.ensureContext(true);
    if (!ctx || ctx.state !== 'running') return;

    const step = this.musicStep++;
    if (this.musicMode === 'calm') {
      // Soft ambient pentatonic arpeggio over Cmaj7 -> Am7 -> Fmaj7 -> G6
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
      ];
      const chord = chords[Math.floor(step / 8) % chords.length];
      const freq = chord[step % chord.length];
      this.playMusicNote(ctx, freq, 0.42, 'sine', 0.026);
      if (step % 4 === 0) {
        this.playMusicNote(ctx, chord[0] * 0.5, 0.85, 'triangle', 0.022);
      }
    } else if (this.musicMode === 'versus') {
      // Energetic 1v1 battle pulse
      const bassPattern = [130.81, 130.81, 155.56, 174.61, 130.81, 130.81, 196.0, 174.61];
      const leadPattern = [523.25, 0, 622.25, 587.33, 523.25, 698.46, 622.25, 783.99];
      const bass = bassPattern[step % bassPattern.length];
      const lead = leadPattern[step % leadPattern.length];
      this.playMusicNote(ctx, bass, 0.19, 'triangle', 0.032);
      if (lead > 0) {
        this.playMusicNote(ctx, lead, 0.16, 'sine', 0.024);
      }
    }
  }

  private playMusicNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number
  ) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.getMusicOutputNode(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.getMusicOutputNode(ctx));
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playPick(skinId: BlockSkinStyle = 'classic') {
    const profile = SKIN_PLACEMENT_SFX[skinId] ?? SKIN_PLACEMENT_SFX.classic;
    const base = Math.max(240, Math.min(920, profile.primaryStartHz * 1.15));
    this.playNoiseTransient('bandpass', 1850, 2.2, 0.016, 0.045);
    this.playTone(base, 0.055, profile.overtoneWave, 0.075, 0, base * 1.28);
  }

  public playPlace(skinId: BlockSkinStyle = 'classic') {
    const p = SKIN_PLACEMENT_SFX[skinId] ?? SKIN_PLACEMENT_SFX.classic;
    // Layered tactile snap: crisp transient tick + skin body + warm sub thump
    this.playNoiseTransient('bandpass', 1450, 1.8, 0.018, 0.075);
    this.playTone(p.primaryStartHz, p.primaryDuration, p.primaryWave, p.primaryGain, 0, p.primaryEndHz);
    this.playTone(
      p.overtoneStartHz,
      p.primaryDuration * 0.78,
      p.overtoneWave,
      p.overtoneGain,
      p.overtoneDelay,
      p.overtoneEndHz
    );
    this.playTone(96, 0.065, 'sine', 0.085, 0, 48);
  }

  public playLineWave(linesCleared = 1, combo = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Sweeping filtered shimmer synced to the 90ms flash -> 19ms/cell directional wave
    const startDelay = 0.068;
    const sweepDuration = Math.min(0.22, 0.12 + linesCleared * 0.028);
    const now = ctx.currentTime + startDelay;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseHz = Math.min(2600, 920 + combo * 140);
    filter.frequency.setValueAtTime(baseHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(4400, baseHz * 1.9), now + sweepDuration);
    filter.Q.setValueAtTime(2.6, now);

    const gain = ctx.createGain();
    const peak = Math.min(0.075, 0.042 + linesCleared * 0.008);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + sweepDuration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(now);
    src.stop(now + sweepDuration + 0.015);
  }

  public playClear(linesCleared: number, combo: number) {
    const safeCombo = Math.max(1, combo);
    const safeLines = Math.max(1, linesCleared);

    // 1) Instant 0ms crack/crystal transient synced with cellFlash (90ms) + punchy low end
    this.playNoiseTransient('highpass', 1750, 1.3, 0.052, 0.078, 0);
    this.playTone(130, 0.115, 'sine', 0.115, 0, 50);

    // 2) Directional wave shimmer sweep matching row/col break progression
    this.playLineWave(safeLines, safeCombo);

    // 3) Combo-scaled rising pentatonic harmonic bell & golden upper shimmer (3+ combo)
    const royalScale = [
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
      2093.0, 2349.32,
    ];
    const startIdx = Math.min(royalScale.length - 3, Math.max(0, safeCombo - 1));
    const notes = Math.min(5, safeLines + (safeCombo >= 3 ? 2 : 1));
    const stepDelay = 0.038;

    for (let i = 0; i < notes; i++) {
      const f = royalScale[Math.min(royalScale.length - 1, startIdx + i)];
      const delay = 0.024 + i * stepDelay;
      this.playTone(f, 0.21, 'triangle', 0.125, delay, f * 1.045);

      if (safeCombo >= 2 && i >= notes - 2) {
        this.playTone(
          Math.min(3520, f * 1.5),
          0.24,
          'sine',
          Math.min(0.095, 0.045 + safeCombo * 0.007),
          delay + 0.014,
          Math.min(3720, f * 1.56)
        );
      }
    }

    // Warm golden brass/bell upper harmonic bloom for 3+ combo or 3+ multi-line clears
    if (safeCombo >= 3 || safeLines >= 3) {
      const rootFreq = royalScale[Math.min(royalScale.length - 1, startIdx + 1)];
      this.playTone(rootFreq * 0.5, 0.26, 'triangle', 0.075, 0.06, rootFreq * 0.505);
      this.playTone(
        Math.min(2637, rootFreq * 2),
        0.28,
        'sine',
        Math.min(0.085, 0.05 + safeCombo * 0.006),
        0.095,
        Math.min(2793, rootFreq * 2.06)
      );
    }
  }

  public playNewRecord() {
    const harpNotes = [783.99, 987.77, 1174.66, 1567.98];
    harpNotes.forEach((f, i) => {
      this.playTone(f, 0.26, 'triangle', 0.13, i * 0.06, f * 1.03);
      this.playTone(f * 2, 0.22, 'sine', 0.055, i * 0.06 + 0.015);
    });
  }

  public playReviveShock() {
    const chord = [392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.playTone(f, 0.32, 'triangle', 0.12, i * 0.045, f * 1.08);
    });
  }

  public playStreakStep(tier: number) {
    const chords = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const count = Math.min(chords.length, 2 + Math.max(1, tier));
    for (let i = 0; i < count; i++) {
      const delay = i * 0.044;
      this.playTone(chords[i], 0.27, 'triangle', 0.105, delay, chords[i] * 1.035);
      this.playTone(chords[i] * 2, 0.22, 'sine', 0.05, delay + 0.018);
    }
  }

  public playPhaseShift(phaseTier: number) {
    this.playStreakStep(phaseTier);
  }

  public playBomb() {
    this.playNoiseTransient('lowpass', 580, 0.9, 0.14, 0.14);
    this.playTone(150, 0.28, 'sawtooth', 0.16, 0, 38);
    this.playTone(95, 0.32, 'square', 0.11, 0.02, 32);
  }

  public playPrism() {
    this.playTone(740, 0.12, 'sine', 0.11, 0, 1320);
    this.playTone(987, 0.14, 'triangle', 0.1, 0.06, 1568);
  }

  public playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone(f, 0.24, 'triangle', 0.15, i * 0.08));
  }

  public playLose() {
    const notes = [392.0, 349.23, 293.66, 220.0];
    notes.forEach((f, i) => {
      const delay = i * 0.105;
      this.playTone(f, 0.25, 'triangle', 0.095, delay, f * 0.96);
      this.playTone(f * 0.5, 0.28, 'sine', 0.06, delay + 0.01, f * 0.48);
    });
  }

  public playGameOver() {
    this.playLose();
  }

  public playClick() {
    this.playNoiseTransient('bandpass', 2400, 2.5, 0.01, 0.03);
    this.playTone(680, 0.04, 'sine', 0.065, 0, 820);
  }

  public playUnlock() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, i) => this.playTone(f, 0.2, 'sine', 0.14, i * 0.065));
  }

  public vibrate(pattern: number | number[]) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported devices
      }
    }
  }
}

export const sound = new SoundEngine();
