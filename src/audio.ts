import type { GameEvent } from './types.ts';
import type { VoiceBank } from './voice.ts';

type AudioCtor = typeof AudioContext;

// Playful C-major music-box melody (Hz, 0 = rest)
const MELODY_HZ = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 0,
  587.33, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 0,
  523.25, 587.33, 659.25, 783.99, 659.25, 523.25, 587.33, 0,
  659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25, 0,
];
const BASS_HZ = [
  261.63, 0, 0, 0, 261.63, 0, 0, 0,
  293.66, 0, 0, 0, 196.0, 0, 0, 0,
  220.0, 0, 0, 0, 174.61, 0, 0, 0,
  196.0, 0, 0, 0, 261.63, 0, 0, 0,
];

export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private musicStep = 0;
  private musicAccum = 0;
  private voice: VoiceBank | null;

  constructor(voice: VoiceBank | null = null, initialMusic = true) {
    this.voice = voice;
    this.musicEnabled = initialMusic;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    return this.musicEnabled;
  }

  public unlock(): void {
    try {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          void this.ctx.resume().catch(() => {});
        }
        return;
      }
      const win = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
      const Ctor = win.AudioContext ?? win.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
    }
  }

  public tickMusic(dt: number, active: boolean): void {
    if (!active || this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') {
      return;
    }
    this.musicAccum += dt;
    const stepDur = 0.24;
    if (this.musicAccum < stepDur) return;
    this.musicAccum -= stepDur;

    const note = MELODY_HZ[this.musicStep % MELODY_HZ.length];
    const bass = BASS_HZ[this.musicStep % BASS_HZ.length];
    const now = this.ctx.currentTime;
    try {
      if (note > 0) {
        this.tone(this.ctx, now, 'sine', note, note, 0.28, 0.028);
        this.tone(this.ctx, now, 'triangle', note * 2, note * 2, 0.14, 0.008);
      }
      if (bass > 0) {
        this.tone(this.ctx, now, 'triangle', bass, bass, 0.42, 0.02);
      }
    } catch {
      // Ignore individual synth hiccups
    }
    this.musicStep = (this.musicStep + 1) % MELODY_HZ.length;
  }

  public playEvents(events: readonly GameEvent[]): void {
    if (this.muted) return;
    for (const ev of events) {
      if (ev.type === 'sparkle_blast') {
        this.voice?.play('haaa_yaa', this.muted);
      } else if (ev.type === 'zombie_defeat') {
        this.voice?.play('poof', this.muted);
      } else if (ev.type === 'round_clear') {
        this.voice?.play('round_clear', this.muted);
      }

      if (!this.ctx || this.ctx.state !== 'running') continue;
      try {
        this.playOne(ev);
      } catch {
        // Ignore individual audio synth failures cleanly
      }
    }
  }

  private playOne(ev: GameEvent): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (ev.type) {
      case 'swing':
        if (ev.weapon === 'hammer') {
          this.tone(ctx, now, 'triangle', 180, 75, 0.16, 0.14);
        } else if (ev.weapon === 'knife') {
          this.tone(ctx, now, 'sine', 620, 260, 0.08, 0.08);
        } else if (ev.weapon === 'boomerang') {
          this.tone(ctx, now, 'sine', 340, 720, 0.16, 0.09);
        } else {
          this.tone(ctx, now, 'triangle', 420, 160, 0.14, 0.11);
        }
        break;
      case 'shoot':
        if (ev.weapon === 'rifle') {
          this.tone(ctx, now, 'sawtooth', 760, 190, 0.14, 0.09);
        } else if (ev.weapon === 'confetti') {
          this.tone(ctx, now, 'square', 520, 180, 0.09, 0.08);
          this.tone(ctx, now + 0.02, 'triangle', 840, 420, 0.11, 0.07);
        } else {
          this.tone(ctx, now, 'square', 640, 240, 0.09, 0.07);
        }
        break;
      case 'pet_shoot':
        this.tone(ctx, now, 'sine', 780, 1120, 0.07, 0.045);
        break;
      case 'sticker_unlock':
        this.tone(ctx, now, 'sine', 659.25, 659.25, 0.1, 0.09);
        this.tone(ctx, now + 0.09, 'sine', 880, 880, 0.1, 0.09);
        this.tone(ctx, now + 0.18, 'triangle', 1174.66, 1174.66, 0.24, 0.11);
        break;
      case 'reload':
        this.tone(ctx, now, 'sine', 340, 480, 0.08, 0.06);
        break;
      case 'hit':
        this.tone(ctx, now, 'triangle', 260, 140, 0.07, 0.09);
        break;
      case 'zombie_defeat':
        this.tone(ctx, now, 'sine', 420, 880, 0.14, 0.1);
        this.tone(ctx, now + 0.05, 'triangle', 660, 990, 0.12, 0.08);
        break;
      case 'punch_windup':
        this.tone(ctx, now, 'sine', 220, 320, 0.1, 0.05);
        break;
      case 'punch_hit':
        this.tone(ctx, now, 'sawtooth', 160, 70, 0.18, 0.14);
        break;
      case 'boss_slam':
        this.tone(ctx, now, 'triangle', 140, 45, 0.28, 0.18);
        break;
      case 'shield_block':
        this.tone(ctx, now, 'sine', 520, 780, 0.15, 0.11);
        this.tone(ctx, now + 0.05, 'sine', 780, 620, 0.12, 0.08);
        break;
      case 'bubble_drop':
        this.tone(ctx, now, 'sine', 560, 740, 0.09, 0.05);
        break;
      case 'bubble_pop':
        this.tone(ctx, now, 'sine', 660, 1180, 0.12, 0.1);
        this.tone(ctx, now + 0.06, 'triangle', 880, 1320, 0.11, 0.07);
        break;
      case 'sparkle_blast':
        this.tone(ctx, now, 'triangle', 440, 980, 0.28, 0.12);
        this.tone(ctx, now + 0.06, 'sine', 660, 1320, 0.25, 0.09);
        break;
      case 'bubble_shield':
        this.tone(ctx, now, 'sine', 380, 680, 0.2, 0.1);
        break;
      case 'star_rain':
        this.tone(ctx, now, 'sine', 784, 1175, 0.2, 0.09);
        this.tone(ctx, now + 0.1, 'triangle', 988, 1568, 0.24, 0.09);
        break;
      case 'dash':
        this.tone(ctx, now, 'sine', 420, 940, 0.12, 0.08);
        break;
      case 'page_flip':
        this.tone(ctx, now, 'triangle', 280, 520, 0.16, 0.07);
        break;
      case 'round_clear':
        this.tone(ctx, now, 'triangle', 523.25, 523.25, 0.12, 0.1);
        this.tone(ctx, now + 0.1, 'triangle', 659.25, 659.25, 0.12, 0.1);
        this.tone(ctx, now + 0.2, 'triangle', 783.99, 783.99, 0.22, 0.11);
        this.tone(ctx, now + 0.34, 'sine', 1046.5, 1046.5, 0.28, 0.11);
        break;
      case 'player_ko':
        this.tone(ctx, now, 'triangle', 330, 260, 0.22, 0.1);
        this.tone(ctx, now + 0.2, 'triangle', 240, 180, 0.28, 0.1);
        break;
      case 'weapon_swap':
        this.tone(ctx, now, 'sine', 480, 560, 0.05, 0.05);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    start: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }
}
