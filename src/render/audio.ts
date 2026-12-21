import { Capacitor } from '@capacitor/core';
import { haptics } from '../systems/haptics';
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
  ruby: {
    label: 'Yakut Çınlaması',
    primaryWave: 'sine',
    primaryStartHz: 680,
    primaryEndHz: 420,
    primaryDuration: 0.11,
    primaryGain: 0.12,
    overtoneWave: 'triangle',
    overtoneStartHz: 1560,
    overtoneEndHz: 1420,
    overtoneDelay: 0.01,
    overtoneGain: 0.075,
  },
  froststeel: {
    label: 'Buz Çeliği',
    primaryWave: 'triangle',
    primaryStartHz: 740,
    primaryEndHz: 390,
    primaryDuration: 0.1,
    primaryGain: 0.12,
    overtoneWave: 'sine',
    overtoneStartHz: 1840,
    overtoneEndHz: 1620,
    overtoneDelay: 0.006,
    overtoneGain: 0.08,
  },
  dragonscale: {
    label: 'Ejderha Kalkanı',
    primaryWave: 'triangle',
    primaryStartHz: 440,
    primaryEndHz: 210,
    primaryDuration: 0.13,
    primaryGain: 0.14,
    overtoneWave: 'sine',
    overtoneStartHz: 1180,
    overtoneEndHz: 960,
    overtoneDelay: 0.012,
    overtoneGain: 0.085,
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
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public enabled = true;
  public musicEnabled = true;
  public sfxVolume = loadSavedVolume('kuboclash_sfx_vol_v1', 0.9);
  public musicVolume = loadSavedVolume('kuboclash_music_vol_v1', 0.8);

  private static readonly MAX_SFX_VOICES = 16;
  private activeSfxVoices = 0;
  private lastSnapTickAt = 0;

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

  private isContextPaused(ctx: AudioContext): boolean {
    const state = ctx.state as AudioContextState | 'interrupted';
    return state === 'suspended' || state === 'interrupted';
  }

  private playSilentUnlockKick(ctx: AudioContext) {
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore WebKit/Android WebView silent unlock kick errors
    }
  }

  private bindFirstGestureUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const removeListeners = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };
    const onFirstGesture = () => {
      if (!this.enabled && !this.musicEnabled) return;
      const ctx = this.ensureContext(!this.enabled);
      if (!ctx) return;

      this.playSilentUnlockKick(ctx);
      if (ctx.state === 'running') {
        removeListeners();
        return;
      }
      if (this.isContextPaused(ctx)) {
        void ctx
          .resume()
          .then(() => {
            if (this.ctx === ctx && ctx.state === 'running') {
              this.playSilentUnlockKick(ctx);
              removeListeners();
            }
          })
          .catch(() => {});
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

    let isNative = false;
    try {
      isNative =
        typeof Capacitor !== 'undefined' &&
        typeof Capacitor.isNativePlatform === 'function' &&
        Capacitor.isNativePlatform();
    } catch {
      isNative = false;
    }
    if (isNative) {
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
    if (ctx && this.isContextPaused(ctx)) {
      void ctx
        .resume()
        .then(() => {
          if (this.ctx === ctx && ctx.state === 'running') {
            this.playSilentUnlockKick(ctx);
          }
        })
        .catch(() => {});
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
    if (this.ctx && this.isContextPaused(this.ctx) && (this.enabled || this.musicEnabled)) {
      void this.ctx.resume().catch(() => {});
    }
    if (this.musicMode !== 'off' && this.musicEnabled && this.musicTimer === null && typeof window !== 'undefined') {
      const intervalMs = this.getMusicIntervalMs(this.musicMode);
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
        const musicLowpass = this.ctx.createBiquadFilter();
        musicLowpass.type = 'lowpass';
        musicLowpass.frequency.setValueAtTime(
          this.musicMode === 'versus' ? 2200 : 1500,
          this.ctx.currentTime
        );
        musicLowpass.Q.setValueAtTime(0.7, this.ctx.currentTime);
        music.connect(musicLowpass);
        musicLowpass.connect(comp);
        this.musicGain = music;
        this.musicFilter = musicLowpass;
      } catch {
        this.masterLimiter = null;
        this.sfxGain = null;
        this.musicGain = null;
        this.musicFilter = null;
      }
    }
    if (this.isContextPaused(this.ctx)) {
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
      try {
        this.sfxGain.gain.setValueAtTime(clamped, this.ctx.currentTime);
      } catch {
        // Ignore Web Audio errors in restricted/mocked environments
      }
    }
  }

  public setMusicVolume(value: number) {
    const clamped = Math.max(0, Math.min(1, value));
    this.musicVolume = clamped;
    saveVolume('kuboclash_music_vol_v1', clamped);
    if (this.musicGain && this.ctx) {
      try {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setValueAtTime(this.musicEnabled ? clamped : 0, this.ctx.currentTime);
      } catch {
        // Ignore Web Audio errors in restricted/mocked environments
      }
    }
  }

  private duckMusic(durationSec = 0.24) {
    if (!this.enabled || !this.ctx || !this.musicGain || !this.musicEnabled || this.musicVolume <= 0) return;
    try {
      const now = this.ctx.currentTime;
      const baseGain = this.musicVolume;
      const duckGain = Math.max(0.0001, baseGain * 0.708); // -3 dB
      const clampedDuration = Math.max(0.18, Math.min(0.3, durationSec));
      const gainParam = this.musicGain.gain;
      gainParam.cancelScheduledValues(now);
      gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
      gainParam.linearRampToValueAtTime(duckGain, now + 0.015);
      gainParam.setValueAtTime(duckGain, now + clampedDuration * 0.45);
      gainParam.linearRampToValueAtTime(baseGain, now + clampedDuration);
    } catch {
      // Ignore Web Audio errors in restricted/mocked environments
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

  private acquireSfxVoice(maxLifetimeSec: number): (() => void) | null {
    if (this.activeSfxVoices >= SoundEngine.MAX_SFX_VOICES) return null;
    this.activeSfxVoices += 1;
    let released = false;
    let fallbackTimer: number | null = null;
    const release = () => {
      if (released) return;
      released = true;
      if (fallbackTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
    if (typeof window !== 'undefined') {
      fallbackTimer = window.setTimeout(
        release,
        Math.max(120, Math.ceil((maxLifetimeSec + 0.2) * 1000))
      );
    }
    return release;
  }

  private playNoiseTransient(
    filterType: BiquadFilterType,
    centerHz: number,
    q: number,
    duration: number,
    gainPeak: number,
    delay = 0
  ) {
    if (this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const releaseVoice = this.acquireSfxVoice(delay + duration);
    if (!releaseVoice) return;

    try {
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(centerHz, now);
      filter.Q.setValueAtTime(q, now);

      const gain = ctx.createGain();
      const attack = Math.min(0.003, duration * 0.25);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      src.onended = releaseVoice;
      src.start(now);
      src.stop(now + duration + 0.01);
    } catch {
      releaseVoice();
    }
  }

  private getMusicIntervalMs(mode: MusicMode): number {
    return mode === 'versus' ? 234 : 230;
  }

  public setMusicMode(mode: MusicMode) {
    if (this.musicFilter && this.ctx && (mode === 'calm' || mode === 'versus')) {
      try {
        const targetHz = mode === 'versus' ? 2200 : 1500;
        this.musicFilter.frequency.setTargetAtTime(targetHz, this.ctx.currentTime, 0.08);
      } catch {
        // Ignore Web Audio errors in restricted/mocked environments
      }
    }
    if (this.musicMode === mode && (mode === 'off' || this.musicTimer !== null)) return;
    this.musicMode = mode;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (mode === 'off' && this.musicGain && this.ctx) {
      try {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {
        // Ignore Web Audio errors in restricted/mocked environments
      }
    }
    if (mode === 'off' || !this.musicEnabled || this.isBackgrounded || typeof window === 'undefined') return;

    this.musicStep = 0;
    const intervalMs = this.getMusicIntervalMs(mode);
    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, intervalMs);
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      if (this.musicTimer !== null && typeof window !== 'undefined') {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.musicGain && this.ctx) {
        try {
          this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.musicGain.gain.setValueAtTime(0, this.ctx.currentTime);
        } catch {
          // Ignore Web Audio errors in restricted/mocked environments
        }
      }
    } else {
      if (this.musicGain && this.ctx) {
        try {
          this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
          this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
        } catch {
          // Ignore Web Audio errors in restricted/mocked environments
        }
      }
      if (this.musicMode !== 'off') {
        const mode = this.musicMode;
        this.musicMode = 'off';
        this.setMusicMode(mode);
      }
    }
  }

  private tickMusic() {
    if (!this.musicEnabled || this.musicMode === 'off') return;
    const ctx = this.ensureContext(true);
    if (!ctx || ctx.state !== 'running') return;

    const step = this.musicStep++;
    if (this.musicMode === 'calm') {
      // 4-bar progression (8 eighth-notes per bar = 32-step phrase at ~130 BPM / 230ms grid)
      // Fmaj7 -> G6 -> Em7 -> Am9
      const bar = Math.floor(step / 8) % 4;
      const barStep = step % 8;
      const phraseStep = step % 32;

      const pads = [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 329.63], // G6
        [164.81, 196.0, 246.94, 293.66], // Em7
        [220.0, 261.63, 329.63, 493.88], // Am9
      ];
      const subRoots = [87.31, 98.0, 82.41, 110.0]; // F2, G2, E2, A2

      // Soft detuned pad chord on bar start
      if (barStep === 0) {
        this.playMusicPad(ctx, pads[bar], 1.78, 0.011);
      }

      // Warm sub-bass root pulse on beat 1 and gentle beat 3
      if (barStep === 0) {
        this.playMusicNote(ctx, subRoots[bar], 0.56, 'sine', 0.028, 0.03);
      } else if (barStep === 4) {
        this.playMusicNote(ctx, subRoots[bar], 0.42, 'sine', 0.018, 0.025);
      }

      // Playful kalimba/marimba pentatonic motif with breathing room
      const melody = [
        523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0,
        587.33, 0, 783.99, 880.0, 0, 783.99, 659.25, 0,
        659.25, 0, 783.99, 1046.5, 0, 880.0, 783.99, 0,
        880.0, 0, 783.99, 659.25, 587.33, 0, 523.25, 0,
      ];
      const leadFreq = melody[phraseStep];
      if (leadFreq > 0) {
        this.playMusicPluck(ctx, leadFreq, 0.28, 0.026);
      }

      // Gentle brushed shaker on off-beats and soft rim click on beat 3
      if (barStep % 2 === 1) {
        this.playMusicPerc(ctx, 'shaker', barStep === 3 || barStep === 7 ? 0.008 : 0.0055);
      } else if (barStep === 4) {
        this.playMusicPerc(ctx, 'rim', 0.008);
      }
    } else if (this.musicMode === 'versus') {
      // Energetic 1v1 battle pulse (~128 BPM / 234ms 8th-note grid, 32-step phrase)
      // Cm -> Ab -> Fm -> G
      const phraseStep = step % 32;
      const barStep = step % 8;

      const bassPattern = [
        130.81, 130.81, 130.81, 155.56, 130.81, 130.81, 196.0, 174.61,
        103.83, 103.83, 103.83, 130.81, 103.83, 103.83, 155.56, 130.81,
        87.31, 87.31, 87.31, 103.83, 87.31, 87.31, 130.81, 116.54,
        98.0, 98.0, 116.54, 130.81, 98.0, 146.83, 155.56, 196.0,
      ];
      const leadPattern = [
        523.25, 0, 622.25, 587.33, 523.25, 698.46, 622.25, 0,
        415.3, 0, 523.25, 622.25, 587.33, 523.25, 466.16, 0,
        349.23, 0, 415.3, 523.25, 622.25, 587.33, 523.25, 466.16,
        392.0, 466.16, 523.25, 0, 587.33, 622.25, 698.46, 783.99,
      ];

      // Driving filtered synthwave bassline
      this.playMusicBass(ctx, bassPattern[phraseStep], 0.19, 0.032);

      // Crisp arpeggiated lead motif
      const lead = leadPattern[phraseStep];
      if (lead > 0) {
        this.playMusicPluck(ctx, lead, 0.16, 0.02, 'triangle');
      }

      // Four-on-the-floor soft kick on beats + crisp hi-hat on off-beats
      if (barStep % 2 === 0) {
        this.playMusicPerc(ctx, 'kick', 0.052);
      } else {
        this.playMusicPerc(ctx, 'hat', barStep === 3 || barStep === 7 ? 0.015 : 0.011);
      }
    }
  }

  private playMusicNote(
    ctx: AudioContext,
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    attack = 0.02
  ) {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      const safeAttack = Math.min(attack, duration * 0.4);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + safeAttack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(this.getMusicOutputNode(ctx));
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore Web Audio errors in restricted/mocked environments
    }
  }

  private playMusicPad(
    ctx: AudioContext,
    freqs: number[],
    duration: number,
    gainPerVoice: number
  ) {
    try {
      const now = ctx.currentTime;
      const out = this.getMusicOutputNode(ctx);
      const attack = Math.min(0.28, duration * 0.3);
      for (let i = 0; i < freqs.length; i++) {
        const baseFreq = freqs[i];
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        const gain = ctx.createGain();
        oscA.type = 'sine';
        oscB.type = 'triangle';
        oscA.frequency.setValueAtTime(baseFreq * 0.9975, now);
        oscB.frequency.setValueAtTime(baseFreq * 1.0025, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainPerVoice, now + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        oscA.connect(gain);
        oscB.connect(gain);
        gain.connect(out);
        oscA.start(now);
        oscB.start(now);
        oscA.stop(now + duration + 0.03);
        oscB.stop(now + duration + 0.03);
      }
    } catch {
      // Ignore Web Audio errors in restricted/mocked environments
    }
  }

  private playMusicPluck(
    ctx: AudioContext,
    freq: number,
    duration: number,
    gainPeak: number,
    bodyType: OscillatorType = 'sine'
  ) {
    try {
      const now = ctx.currentTime;
      const out = this.getMusicOutputNode(ctx);

      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = bodyType;
      bodyOsc.frequency.setValueAtTime(freq, now);
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.linearRampToValueAtTime(gainPeak, now + 0.005);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      bodyOsc.connect(bodyGain);
      bodyGain.connect(out);
      bodyOsc.start(now);
      bodyOsc.stop(now + duration + 0.02);

      // Subtle harmonic overtone for kalimba/marimba wooden attack
      const overOsc = ctx.createOscillator();
      const overGain = ctx.createGain();
      const overDuration = Math.max(0.05, duration * 0.38);
      overOsc.type = 'sine';
      overOsc.frequency.setValueAtTime(freq * 2, now);
      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.linearRampToValueAtTime(gainPeak * 0.28, now + 0.003);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + overDuration);
      overOsc.connect(overGain);
      overGain.connect(out);
      overOsc.start(now);
      overOsc.stop(now + overDuration + 0.02);
    } catch {
      // Ignore Web Audio errors in restricted/mocked environments
    }
  }

  private playMusicBass(
    ctx: AudioContext,
    freq: number,
    duration: number,
    gainPeak: number
  ) {
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(760, now);
      filter.Q.setValueAtTime(1.6, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.getMusicOutputNode(ctx));
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore Web Audio errors in restricted/mocked environments
    }
  }

  private playMusicPerc(
    ctx: AudioContext,
    kind: 'kick' | 'hat' | 'shaker' | 'rim',
    gainPeak: number
  ) {
    try {
      const now = ctx.currentTime;
      const out = this.getMusicOutputNode(ctx);

      if (kind === 'kick') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.12);
        return;
      }

      if (kind === 'rim') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.02);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(gainPeak, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
        osc.connect(gain);
        gain.connect(out);
        osc.start(now);
        osc.stop(now + 0.03);
        return;
      }

      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const duration = kind === 'hat' ? 0.032 : 0.035;

      filter.type = kind === 'hat' ? 'highpass' : 'bandpass';
      filter.frequency.setValueAtTime(kind === 'hat' ? 6800 : 5200, now);
      filter.Q.setValueAtTime(kind === 'hat' ? 0.8 : 1.4, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + duration + 0.01);
    } catch {
      // Ignore Web Audio errors in restricted/mocked environments
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    delay = 0,
    endFreq?: number,
    lowpassHz?: number
  ) {
    if (this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const releaseVoice = this.acquireSfxVoice(delay + duration);
    if (!releaseVoice) return;

    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }

      const attack = Math.min(0.01, Math.max(0.002, duration * 0.25));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      if (lowpassHz !== undefined) {
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(lowpassHz, now);
        lpf.Q.setValueAtTime(0.7, now);
        osc.connect(lpf);
        lpf.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(this.getOutputNode(ctx));
      osc.onended = releaseVoice;
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      releaseVoice();
    }
  }

  public playPick(skinId: BlockSkinStyle = 'classic') {
    const profile = SKIN_PLACEMENT_SFX[skinId] ?? SKIN_PLACEMENT_SFX.classic;
    const jitter = 1 + (Math.random() * 2 - 1) * 0.03;
    const base = Math.max(240, Math.min(920, profile.primaryStartHz * 1.15)) * jitter;
    this.playNoiseTransient('bandpass', 1850 * jitter, 2.2, 0.016, 0.045);
    this.playTone(base, 0.055, profile.overtoneWave, 0.075, 0, base * 1.28);
  }

  public playPlace(skinId: BlockSkinStyle = 'classic') {
    const p = SKIN_PLACEMENT_SFX[skinId] ?? SKIN_PLACEMENT_SFX.classic;
    const jitter = 1 + (Math.random() * 2 - 1) * 0.03;
    const isHarshSkin =
      skinId === 'magma' ||
      skinId === 'obsidian' ||
      skinId === 'pixel' ||
      skinId === 'cyber';
    const primaryLpf =
      isHarshSkin || p.primaryWave === 'sawtooth' || p.primaryWave === 'square'
        ? 2400
        : undefined;
    const overtoneLpf =
      isHarshSkin || p.overtoneWave === 'sawtooth' || p.overtoneWave === 'square'
        ? 2400
        : undefined;

    // Layered tactile snap: crisp transient tick + skin body + warm sub thump
    this.playNoiseTransient('bandpass', 1450 * jitter, 1.8, 0.018, 0.075);
    this.playTone(
      p.primaryStartHz * jitter,
      p.primaryDuration,
      p.primaryWave,
      p.primaryGain,
      0,
      p.primaryEndHz * jitter,
      primaryLpf
    );
    this.playTone(
      p.overtoneStartHz * jitter,
      p.primaryDuration * 0.78,
      p.overtoneWave,
      p.overtoneGain,
      p.overtoneDelay,
      p.overtoneEndHz * jitter,
      overtoneLpf
    );
    this.playTone(96 * jitter, 0.065, 'sine', 0.085, 0, 48 * jitter);
  }

  public playLineWave(linesCleared = 1, combo = 1) {
    if (this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Sweeping filtered shimmer synced to the 90ms flash -> 19ms/cell directional wave
    const startDelay = 0.068;
    const sweepDuration = Math.min(0.22, 0.12 + linesCleared * 0.028);
    const releaseVoice = this.acquireSfxVoice(startDelay + sweepDuration);
    if (!releaseVoice) return;

    try {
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
      src.onended = releaseVoice;
      src.start(now);
      src.stop(now + sweepDuration + 0.015);
    } catch {
      releaseVoice();
    }
  }

  public playClear(linesCleared: number, combo: number) {
    if (!this.enabled || this.sfxVolume <= 0) return;
    const safeCombo = Math.max(1, combo);
    const safeLines = Math.max(1, linesCleared);

    if (safeCombo >= 3) {
      this.duckMusic(Math.min(0.3, 0.2 + (safeCombo - 3) * 0.02));
    }

    // Budget <= 8 voices per clear (3 base voices + up to 5 melodic voices)
    let remainingVoices = 8;

    // 1) Instant 0ms crack/crystal transient synced with cellFlash (90ms) + punchy low end
    this.playNoiseTransient('highpass', 1750, 1.3, 0.052, 0.078, 0);
    this.playTone(130, 0.115, 'sine', 0.115, 0, 50);
    remainingVoices -= 2;

    // 2) Directional wave shimmer sweep matching row/col break progression
    this.playLineWave(safeLines, safeCombo);
    remainingVoices -= 1;

    // 3) Combo-scaled rising 14-step pentatonic harmonic bell (C5-G7) & upper shimmer
    const royalScale = [
      523.25, 587.33, 659.25, 783.99, 880.0,
      1046.5, 1174.66, 1318.51, 1567.98, 1760.0,
      2093.0, 2349.32, 2637.02, 3135.96,
    ];
    const hasBloom = safeCombo >= 3 || safeLines >= 3;
    const hasFinalShimmer = safeCombo >= 2;
    const reservedExtra = (hasFinalShimmer ? 1 : 0) + (hasBloom ? 1 : 0);
    const maxArpNotes = Math.max(1, remainingVoices - reservedExtra);
    const startIdx = Math.min(royalScale.length - 3, Math.max(0, safeCombo - 1));
    const notes = Math.min(maxArpNotes, safeLines + (safeCombo >= 3 ? 2 : 1));
    const stepDelay = 0.038;

    for (let i = 0; i < notes && remainingVoices > 0; i++) {
      const f = royalScale[Math.min(royalScale.length - 1, startIdx + i)];
      const delay = 0.024 + i * stepDelay;
      this.playTone(f, 0.21, 'triangle', 0.125, delay);
      remainingVoices -= 1;

      if (hasFinalShimmer && i === notes - 1 && remainingVoices > 0) {
        this.playTone(
          Math.min(3520, f * 1.5),
          0.24,
          'sine',
          Math.min(0.095, 0.045 + safeCombo * 0.007),
          delay + 0.014
        );
        remainingVoices -= 1;
      }
    }

    // Warm golden bell upper harmonic bloom for 3+ combo or 3+ multi-line clears
    if (hasBloom && remainingVoices > 0) {
      const rootFreq = royalScale[Math.min(royalScale.length - 1, startIdx + 1)];
      this.playTone(
        Math.min(3135.96, rootFreq * 2),
        0.28,
        'sine',
        Math.min(0.085, 0.05 + safeCombo * 0.006),
        0.095
      );
      remainingVoices -= 1;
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

  public playSnapTick() {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastSnapTickAt < 40) return;
    this.lastSnapTickAt = nowMs;
    this.playNoiseTransient('bandpass', 2200, 2.4, 0.01, 0.025);
    this.playTone(540, 0.012, 'sine', 0.032, 0, 680);
  }

  public playWheelTick(progress = 0) {
    const p = Math.max(0, Math.min(1, progress));
    this.playNoiseTransient('bandpass', 2600 - p * 500, 3.0, 0.014, 0.042);
    this.playTone(960 - p * 240, 0.024, 'triangle', 0.055, 0, 620 - p * 140);
  }

  public playMatchStart() {
    this.playTone(392.0, 0.16, 'triangle', 0.11, 0);
    this.playTone(783.99, 0.14, 'sine', 0.055, 0.006);
    this.playTone(587.33, 0.28, 'triangle', 0.135, 0.11);
    this.playTone(1174.66, 0.26, 'sine', 0.065, 0.118);
  }

  public playClick() {
    const jitter = 1 + (Math.random() * 2 - 1) * 0.04;
    this.playTone(420 * jitter, 0.045, 'sine', 0.065, 0, 760 * jitter);
    this.playTone(210 * jitter, 0.036, 'sine', 0.055, 0, 145 * jitter);
  }

  public playChestOpen() {
    // 1) 3-beat latch rattle
    for (let i = 0; i < 3; i++) {
      const t = i * 0.065;
      this.playNoiseTransient('bandpass', 2200 + i * 260, 3.2, 0.016, 0.045, t);
      this.playTone(340 + i * 55, 0.028, 'triangle', 0.05, t, 260 + i * 40);
    }

    // 2) Cork pop
    this.playTone(220, 0.065, 'sine', 0.11, 0.22, 680);
    this.playNoiseTransient('bandpass', 1600, 1.8, 0.032, 0.06, 0.225);

    // 3) Ascending Cmaj9 celesta cascade (C5 - E5 - G5 - B5 - D6 - G6)
    const cmaj9 = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    cmaj9.forEach((f, i) => {
      const delay = 0.285 + i * 0.048;
      const isTop = i === cmaj9.length - 1;
      this.playTone(f, isTop ? 0.42 : 0.26, 'sine', isTop ? 0.12 : 0.095, delay);
      if (i >= 2) {
        this.playTone(f * 2, isTop ? 0.3 : 0.16, 'sine', 0.04, delay + 0.006);
      }
    });
  }

  public playTrophyClink(stepIndex = 0) {
    const safeStep = Math.max(0, Math.min(24, Math.floor(stepIndex)));
    const fundamental = 880 * Math.pow(2, safeStep / 12);
    const partial = fundamental * 2.756;
    this.playNoiseTransient('highpass', 3200, 1.8, 0.01, 0.035);
    this.playTone(fundamental, 0.24, 'sine', 0.1, 0);
    this.playTone(partial, 0.14, 'sine', 0.055, 0);
  }

  public playUnlock() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, i) => this.playTone(f, 0.2, 'sine', 0.14, i * 0.065));
  }

  public vibrate(pattern: number | number[]) {
    if (!haptics.enabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported devices
      }
    }
  }
}

export const sound = new SoundEngine();
