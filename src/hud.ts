import {
  ACCESSORY_OPTIONS,
  DRESS_OPTIONS,
  levelNameForRound,
  PATTERN_OPTIONS,
  PET_OPTIONS,
  PLAYER_CFG,
  STICKER_DEFS,
  WEAPON_ORDER,
  WEAPONS,
  type GameState,
  type OutfitConfig,
  type StickerId,
  type VoiceClipId,
  type WeaponId,
} from './types.ts';
import { isWeaponUnlocked, weaponUnlockedOnRound } from './logic.ts';
import type { VoiceBank } from './voice.ts';

export interface HudCallbacks {
  onPlay: () => void;
  onRetryRound: () => void;
  onRestartAll: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onSelectWeapon: (weapon: WeaponId) => void;
  onSparkleBlast: () => void;
  onBubbleShield: () => void;
  onStarRain: () => void;
  onDash: () => void;
  onAdvanceRound: () => void;
  onOutfitChange: (next: OutfitConfig) => void;
  onTouchState: (action: 'left' | 'right' | 'jump' | 'attack', active: boolean) => void;
}

// F-11 fix: matching crisp inline SVG doodle icons (no OS-dependent emoji overlap!)
const WEAPON_SVGS: Readonly<Record<WeaponId, string>> = {
  axe: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 20L11 6" stroke="#2f293d" stroke-width="2.5" stroke-linecap="round"/><path d="M11 5Q20 4 19 13Q14 10 9 11Z" fill="#d0bfff" stroke="#2f293d" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  knife: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="3" y="10" width="7" height="4" rx="1" fill="#74c0fc" stroke="#2f293d" stroke-width="1.6"/><path d="M10 10L21 12L10 14Z" fill="#e7f5ff" stroke="#2f293d" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  hammer: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 21V9" stroke="#2f293d" stroke-width="2.6" stroke-linecap="round"/><rect x="4" y="4" width="16" height="7" rx="2" fill="#ffd166" stroke="#2f293d" stroke-width="1.8"/></svg>',
  pistol: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="4" y="7" width="15" height="6" rx="2" fill="#63e6be" stroke="#2f293d" stroke-width="1.8"/><rect x="5" y="13" width="5" height="6" rx="1" fill="#20c997" stroke="#2f293d" stroke-width="1.6"/></svg>',
  rifle: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="2" y="10" width="20" height="5" rx="2" fill="#b197fc" stroke="#2f293d" stroke-width="1.6"/><rect x="9" y="6" width="7" height="4" rx="1" fill="#ffe082" stroke="#2f293d" stroke-width="1.4"/><circle cx="21" cy="12.5" r="2" fill="#72efdd"/></svg>',
  confetti: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M3 13L19 5L19 19L3 15Z" fill="#ff8cc6" stroke="#2f293d" stroke-width="1.8" stroke-linejoin="round"/><circle cx="21" cy="7" r="1.8" fill="#ffd166"/><circle cx="21" cy="16" r="1.6" fill="#72efdd"/></svg>',
  boomerang: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 16Q12 2 20 16" fill="none" stroke="#2f293d" stroke-width="6" stroke-linecap="round"/><path d="M4 16Q12 2 20 16" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/></svg>',
};

const STICKER_SVGS: Readonly<Record<StickerId, string>> = {
  first_poof: '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="11" fill="#fff9db" stroke="#2f293d" stroke-width="2.2"/><path d="M18 5L21 14L30 14L23 20L25 29L18 23L11 29L13 20L6 14L15 14Z" fill="#ff8cc6" stroke="#2f293d" stroke-width="1.6"/></svg>',
  pocket_pro: '<svg viewBox="0 0 36 36" width="32" height="32"><rect x="7" y="9" width="22" height="19" rx="6" fill="#d0bfff" stroke="#2f293d" stroke-width="2.2"/><path d="M10 14H26" stroke="#2f293d" stroke-width="1.8" stroke-dasharray="3 2"/><circle cx="18" cy="21" r="2.8" fill="#ffd166" stroke="#2f293d" stroke-width="1.4"/></svg>',
  bubble_popper: '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="12" fill="#c3fae8" stroke="#20c997" stroke-width="2.4"/><path d="M12 13A6 6 0 0 1 17 10" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M18 24C13 20 12 15 16 15C17.5 15 18 16.5 18 16.5C18 16.5 18.5 15 20 15C24 15 23 20 18 24Z" fill="#ff8cc6" stroke="#2f293d" stroke-width="1.4"/></svg>',
  dodger: '<svg viewBox="0 0 36 36" width="32" height="32"><path d="M6 21Q18 6 30 21" fill="none" stroke="#2f293d" stroke-width="6" stroke-linecap="round"/><path d="M6 21Q18 6 30 21" fill="none" stroke="#72efdd" stroke-width="3" stroke-linecap="round"/></svg>',
  clean_sweep: '<svg viewBox="0 0 36 36" width="32" height="32"><path d="M18 30C8 23 6 12 13 10C16 9 18 12 18 12C18 12 20 9 23 10C30 12 28 23 18 30Z" fill="#ffd166" stroke="#2f293d" stroke-width="2.2"/></svg>',
  boss_buster: '<svg viewBox="0 0 36 36" width="32" height="32"><path d="M7 26L8 12L14 18L18 8L22 18L28 12L29 26Z" fill="#ffd166" stroke="#2f293d" stroke-width="2.2" stroke-linejoin="round"/><circle cx="18" cy="21" r="3" fill="#ff8cc6" stroke="#2f293d" stroke-width="1.3"/></svg>',
  star_caller: '<svg viewBox="0 0 36 36" width="32" height="32"><path d="M12 6L14 12L20 12L15 16L17 22L12 18L7 22L9 16L4 12L10 12Z" fill="#ffd43b" stroke="#2f293d" stroke-width="1.4"/><path d="M25 14L27 19L32 19L28 22L29 27L25 24L21 27L22 22L18 19L23 19Z" fill="#ff8cc6" stroke="#2f293d" stroke-width="1.4"/></svg>',
  round_five: '<svg viewBox="0 0 36 36" width="32" height="32"><circle cx="18" cy="18" r="13" fill="#e5dbff" stroke="#7048e8" stroke-width="2.4"/><text x="18" y="23" text-anchor="middle" font-size="15" font-weight="900" fill="#7048e8">5</text></svg>',
};

const VOICE_SLOTS: ReadonlyArray<{ id: VoiceClipId; label: string }> = [
  { id: 'haaa_yaa', label: '"haaa yaa!" (Sparkle Blast)' },
  { id: 'poof', label: '"POOF!" (Zombie Vanish)' },
  { id: 'round_clear', label: '"Yay!" (Round Complete)' },
];

export class GameHud {
  private root: HTMLElement;
  private cb: HudCallbacks;
  private voice: VoiceBank;
  private lastKey = '';
  private outfit: OutfitConfig;
  private outfitBestRound = 1;
  private openModal: 'none' | 'outfit' | 'voice' | 'stickers' = 'none';
  private lastUnlockedStickers: readonly StickerId[] = [];
  private lastMode: GameState['mode'] = 'title';

  private syncTouchVisibility(mode: GameState['mode']): void {
    const show = this.touchEnabled && (mode === 'playing' || mode === 'round_clear') && this.openModal === 'none';
    this.touchLeftPad.classList.toggle('hidden', !show);
    this.touchRightPad.classList.toggle('hidden', !show);
    this.touchBtn.textContent = this.touchEnabled ? 'Touch On' : 'Touch';
    this.touchBtn.style.opacity = this.touchEnabled ? '1' : '0.68';
  }

  private heartsEl!: HTMLElement;
  private pointsEl!: HTMLElement;
  private roundEl!: HTMLElement;
  private remainEl!: HTMLElement;
  private bestEl!: HTMLElement;
  private stickersBtn!: HTMLButtonElement;
  private musicBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private blastBtn!: HTMLButtonElement;
  private blastCdEl!: HTMLElement;
  private chargeFillEl!: HTMLElement;
  private shieldBtn!: HTMLButtonElement;
  private shieldCdEl!: HTMLElement;
  private starBtn!: HTMLButtonElement;
  private starCdEl!: HTMLElement;
  private dashBtn!: HTMLButtonElement;
  private dashCdEl!: HTMLElement;
  private buffsRowEl!: HTMLElement;
  private pocketsBar!: HTMLElement;
  private pocketButtons = new Map<WeaponId, { btn: HTMLButtonElement; ammoEl: HTMLElement }>();
  private titleOverlay!: HTMLElement;
  private pauseOverlay!: HTMLElement;
  private clearOverlay!: HTMLElement;
  private clearTitleEl!: HTMLElement;
  private clearSubEl!: HTMLElement;
  private retryOverlay!: HTMLElement;
  private retryBtn!: HTMLButtonElement;
  private retryStatsEl!: HTMLElement;
  private outfitOverlay!: HTMLElement;
  private outfitBodyEl!: HTMLElement;
  private voiceOverlay!: HTMLElement;
  private voiceStatusEl!: HTMLElement;
  private voiceBodyEl!: HTMLElement;
  private stickersOverlay!: HTMLElement;
  private stickersGridEl!: HTMLElement;
  private stickerToastEl!: HTMLElement;
  private touchLeftPad!: HTMLElement;
  private touchRightPad!: HTMLElement;
  private touchBtn!: HTMLButtonElement;
  private touchEnabled = false;

  constructor(root: HTMLElement, callbacks: HudCallbacks, voice: VoiceBank, initialOutfit: OutfitConfig) {
    this.root = root;
    this.cb = callbacks;
    this.voice = voice;
    this.outfit = { ...initialOutfit };
    this.touchEnabled =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0);
    this.injectStyles();
    this.buildDom();
  }

  public setOutfit(outfit: OutfitConfig): void {
    this.outfit = { ...outfit };
    if (this.openModal === 'outfit') this.renderOutfitOptions();
  }

  private injectStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      * { box-sizing: border-box; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
      html, body {
        margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
        background: #efe6f7; touch-action: manipulation;
        font-family: "Comic Sans MS", "Chalkboard SE", "Segoe Print", system-ui, sans-serif;
        color: #2f293d;
      }
      #app { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; padding: 10px; }
      #stage-wrap {
        position: relative;
        width: min(100vw - 20px, calc((100vh - 20px) * 16 / 9));
        aspect-ratio: 16 / 9;
        border: 4px solid #2f293d;
        border-radius: 18px;
        box-shadow: 0 12px 0 rgba(47, 41, 61, 0.16);
        overflow: hidden;
        background: #fffdf6;
      }
      #game-canvas { display: block; width: 100%; height: 100%; cursor: crosshair; }
      #hud-root { position: absolute; inset: 0; pointer-events: none; }
      .hud-top {
        position: absolute; top: 8px; left: 10px; right: 10px;
        display: flex; justify-content: space-between; align-items: center; gap: 5px; flex-wrap: nowrap;
      }
      .hud-group { display: flex; flex-wrap: nowrap; align-items: center; gap: 4px; }
      .hud-powers {
        position: absolute; top: 44px; left: 10px;
        display: flex; flex-wrap: nowrap; align-items: center; gap: 5px;
      }
      .buffs-row {
        position: absolute; top: 44px; right: 10px;
        display: flex; gap: 5px; align-items: center;
      }
      .doodle-chip {
        pointer-events: auto;
        background: rgba(255, 253, 246, 0.94);
        border: 2.5px solid #2f293d;
        border-radius: 11px;
        padding: 3px 7px;
        font-weight: 800;
        font-size: clamp(9.5px, 1.05vw, 13.5px);
        box-shadow: 0 2px 0 #2f293d;
        display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;
      }
      .doodle-btn { cursor: pointer; font-family: inherit; color: #2f293d; }
      .doodle-btn:hover { transform: translateY(-1px); }
      .doodle-btn:active { transform: translateY(1px); }
      .hearts-row { font-size: clamp(13px, 1.5vw, 20px); letter-spacing: 1px; line-height: 1; }
      .power-btn.blast { background: #fff0f6; }
      .power-btn.shield { background: #e3fafc; }
      .power-btn.star { background: #fff9db; }
      .power-btn.dash { background: #f3f0ff; }
      .power-btn.cooling { opacity: 0.65; background: #f1f3f5; }
      .charge-bar {
        width: clamp(32px, 4vw, 56px); height: 7px;
        background: #ffffff; border: 1.5px solid #2f293d; border-radius: 6px; overflow: hidden;
      }
      .charge-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #ff8cc6, #ffd166, #72efdd); transition: width 0.1s linear; }
      .buff-pill {
        background: #fff3bf; border: 2px solid #2f293d; border-radius: 10px;
        padding: 2px 7px; font-size: clamp(9px, 0.95vw, 12px); font-weight: 900;
      }
      .pockets-bar {
        position: absolute; bottom: 2%; left: 50%; transform: translateX(-50%);
        display: flex; gap: clamp(3px, 0.55vw, 8px);
        padding: 4px 7px;
        background: rgba(243, 217, 250, 0.9);
        border: 2.5px solid #2f293d; border-radius: 14px;
        box-shadow: 0 3px 0 #2f293d; pointer-events: auto;
      }
      .pocket-btn {
        position: relative;
        min-width: clamp(50px, 6.4vw, 86px);
        padding: 3px 5px 2px;
        border: 2.2px solid #2f293d; border-radius: 6px 6px 11px 11px;
        font-family: inherit; font-weight: 800; color: #2f293d; cursor: pointer;
        display: flex; flex-direction: column; align-items: center; gap: 1px;
        box-shadow: 0 2px 0 #2f293d;
      }
      .pocket-btn::before {
        content: ""; position: absolute; top: 2px; left: 4px; right: 4px;
        border-top: 1.5px dashed rgba(47, 41, 61, 0.35);
      }
      .pocket-btn.active { transform: translateY(-4px) scale(1.04); box-shadow: 0 4px 0 #2f293d; }
      .pocket-btn.locked { opacity: 0.45; filter: grayscale(0.75); cursor: not-allowed; }
      .pocket-key { font-size: clamp(7.5px, 0.72vw, 9.5px); opacity: 0.72; line-height: 1; }
      .pocket-label {
        font-size: clamp(8.5px, 0.92vw, 12px); line-height: 1.1; white-space: nowrap;
        display: inline-flex; align-items: center; gap: 3px;
      }
      .pocket-ammo { font-size: clamp(7.5px, 0.72vw, 9.5px); color: #5f3dc4; line-height: 1; }
      .overlay {
        position: absolute; inset: 0; display: none; align-items: center; justify-content: center;
        pointer-events: auto; z-index: 5;
      }
      .overlay.visible { display: flex; }
      .overlay.title-pos { align-items: flex-start; padding-top: clamp(34px, 7vh, 58px); pointer-events: none; }
      .overlay.title-pos .overlay-card { pointer-events: auto; }
      .overlay-card {
        background: rgba(255, 253, 246, 0.96);
        border: 4px solid #2f293d; border-radius: 22px;
        padding: clamp(12px, 1.8vw, 22px) clamp(16px, 2.4vw, 30px);
        box-shadow: 0 8px 0 #2f293d; text-align: center;
        max-width: min(560px, 88%); max-height: 88%; overflow-y: auto;
      }
      .overlay-title { margin: 0 0 6px; font-size: clamp(20px, 2.8vw, 36px); color: #7048e8; line-height: 1.1; }
      .overlay-sub { margin: 0 0 12px; font-size: clamp(11px, 1.2vw, 15px); color: #495057; }
      .cta-btn {
        background: #ffd166; border: 3px solid #2f293d; border-radius: 14px;
        padding: 8px 20px; font-family: inherit; font-weight: 900;
        font-size: clamp(13px, 1.5vw, 19px); color: #2f293d;
        box-shadow: 0 4px 0 #2f293d; cursor: pointer; margin: 3px 5px;
      }
      .cta-btn.secondary { background: #e7f5ff; font-size: clamp(11px, 1.25vw, 15px); padding: 6px 14px; }
      .cta-btn.pink { background: #ffd6e7; font-size: clamp(11px, 1.25vw, 15px); padding: 6px 14px; }
      .cta-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 #2f293d; }
      .controls-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; margin-bottom: 12px; }
      .ctrl-pill {
        background: #f3f0ff; border: 2px solid #2f293d; border-radius: 9px;
        padding: 2px 7px; font-size: clamp(9.5px, 0.92vw, 12px); font-weight: 700;
      }
      .custom-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 6px 0 12px; }
      .custom-label { font-weight: 900; font-size: 13px; color: #5f3dc4; margin-top: 6px; }
      .swatch-btn {
        border: 2.5px solid #2f293d; border-radius: 12px; padding: 5px 10px;
        font-family: inherit; font-weight: 800; font-size: 12px; cursor: pointer;
        display: inline-flex; align-items: center; gap: 5px; color: #2f293d; background: #fffdf6;
      }
      .swatch-btn.selected { outline: 3px solid #7048e8; background: #f3f0ff; }
      .swatch-btn:disabled { opacity: 0.48; cursor: not-allowed; }
      .swatch-dot { width: 14px; height: 14px; border-radius: 50%; border: 2px solid #2f293d; display: inline-block; }
      .voice-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 6px 10px; margin: 6px 0; background: #f8f0fc;
        border: 2px solid #2f293d; border-radius: 12px; font-size: 12.5px; font-weight: 800;
      }
      .stickers-grid {
        display: grid; grid-template-columns: repeat(4, minmax(92px, 1fr)); gap: 8px; margin: 10px 0 14px;
      }
      .sticker-cell {
        border: 2.5px solid #2f293d; border-radius: 14px; padding: 8px 6px;
        display: flex; flex-direction: column; align-items: center; gap: 3px;
        font-size: 11px; font-weight: 800; text-align: center;
      }
      .sticker-cell.locked { opacity: 0.45; filter: grayscale(1); background: #f1f3f5; }
      .sticker-hint { font-size: 9.5px; color: #495057; font-weight: 700; }
      .sticker-toast {
        position: absolute; top: 82px; left: 50%; transform: translateX(-50%);
        background: #fff9db; border: 3px solid #2f293d; border-radius: 16px;
        padding: 6px 14px; box-shadow: 0 5px 0 #2f293d;
        font-weight: 900; font-size: 14px; color: #7048e8;
        display: none; align-items: center; gap: 8px; z-index: 6;
      }
      .sticker-toast.visible { display: flex; }
      .touch-pad {
        position: absolute; bottom: 2%; height: 13.2%;
        display: flex; align-items: center; gap: 10px; pointer-events: auto; z-index: 4;
      }
      .touch-pad.left { left: 1.5%; }
      .touch-pad.right { right: 1.5%; }
      .touch-btn {
        height: 100%; aspect-ratio: 1 / 1;
        border-radius: 50%; border: 3px solid #2f293d;
        background: rgba(255, 253, 246, 0.92);
        box-shadow: 0 3px 0 rgba(47, 41, 61, 0.5);
        font-family: inherit; font-weight: 900;
        font-size: clamp(11px, 1.5vw, 18px); color: #2f293d;
        display: flex; align-items: center; justify-content: center;
        touch-action: none; cursor: pointer; padding: 0;
      }
      .touch-btn.arrow { font-size: clamp(16px, 2.4vw, 28px); background: rgba(243, 240, 255, 0.94); }
      .touch-btn.jump { background: rgba(208, 235, 255, 0.95); }
      .touch-btn.attack { background: rgba(255, 214, 231, 0.96); }
      .touch-btn.pressed { transform: translateY(3px) scale(0.95); box-shadow: 0 1px 0 rgba(47, 41, 61, 0.5); }
      .banner-clear {
        background: rgba(255, 249, 219, 0.96); border: 4px solid #2f293d; border-radius: 22px;
        padding: 16px 32px; box-shadow: 0 8px 0 #2f293d; text-align: center;
      }
      .hidden { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  private buildDom(): void {
    const top = document.createElement('div');
    top.className = 'hud-top';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'hud-group';
    const heartsChip = document.createElement('div');
    heartsChip.className = 'doodle-chip';
    this.heartsEl = document.createElement('span');
    this.heartsEl.className = 'hearts-row';
    heartsChip.appendChild(this.heartsEl);

    const outfitBtn = document.createElement('button');
    outfitBtn.type = 'button';
    outfitBtn.className = 'doodle-chip doodle-btn';
    outfitBtn.textContent = 'Dress';
    outfitBtn.addEventListener('click', () => this.toggleModal('outfit'));

    const voiceBtn = document.createElement('button');
    voiceBtn.type = 'button';
    voiceBtn.className = 'doodle-chip doodle-btn';
    voiceBtn.textContent = 'Voice';
    voiceBtn.addEventListener('click', () => this.toggleModal('voice'));

    this.stickersBtn = document.createElement('button');
    this.stickersBtn.type = 'button';
    this.stickersBtn.className = 'doodle-chip doodle-btn';
    this.stickersBtn.style.background = '#fff9db';
    this.stickersBtn.textContent = 'Stickers 0/8';
    this.stickersBtn.addEventListener('click', () => this.toggleModal('stickers'));

    leftGroup.append(heartsChip, outfitBtn, voiceBtn, this.stickersBtn);

    const rightGroup = document.createElement('div');
    rightGroup.className = 'hud-group';

    const pointsChip = document.createElement('div');
    pointsChip.className = 'doodle-chip';
    this.pointsEl = document.createElement('span');
    pointsChip.appendChild(this.pointsEl);

    const roundChip = document.createElement('div');
    roundChip.className = 'doodle-chip';
    this.roundEl = document.createElement('span');
    this.remainEl = document.createElement('span');
    this.remainEl.style.color = '#7048e8';
    roundChip.append(this.roundEl, this.remainEl);

    const bestChip = document.createElement('div');
    bestChip.className = 'doodle-chip';
    this.bestEl = document.createElement('span');
    bestChip.appendChild(this.bestEl);

    this.pauseBtn = document.createElement('button');
    this.pauseBtn.type = 'button';
    this.pauseBtn.className = 'doodle-chip doodle-btn';
    this.pauseBtn.textContent = '⏸';
    this.pauseBtn.addEventListener('click', () => this.cb.onTogglePause());

    this.touchBtn = document.createElement('button');
    this.touchBtn.type = 'button';
    this.touchBtn.className = 'doodle-chip doodle-btn';
    this.touchBtn.title = 'Toggle Tablet Touch Buttons';
    this.touchBtn.addEventListener('click', () => {
      this.touchEnabled = !this.touchEnabled;
      this.lastKey = '';
      this.syncTouchVisibility(this.lastMode);
    });

    this.musicBtn = document.createElement('button');
    this.musicBtn.type = 'button';
    this.musicBtn.className = 'doodle-chip doodle-btn';
    this.musicBtn.title = 'Toggle Music-Box Melody';
    this.musicBtn.addEventListener('click', () => this.cb.onToggleMusic());

    this.muteBtn = document.createElement('button');
    this.muteBtn.type = 'button';
    this.muteBtn.className = 'doodle-chip doodle-btn';
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());

    rightGroup.append(pointsChip, roundChip, bestChip, this.touchBtn, this.pauseBtn, this.musicBtn, this.muteBtn);
    top.append(leftGroup, rightGroup);

    // Powers strip directly beneath top left
    const powersRow = document.createElement('div');
    powersRow.className = 'hud-powers';
    powersRow.id = 'powers-row';

    this.blastBtn = document.createElement('button');
    this.blastBtn.type = 'button';
    this.blastBtn.className = 'doodle-chip doodle-btn power-btn blast';
    this.blastBtn.innerHTML = '<span>Sparkle [Space]</span>';
    this.blastCdEl = document.createElement('span');
    const chargeBar = document.createElement('div');
    chargeBar.className = 'charge-bar';
    this.chargeFillEl = document.createElement('div');
    this.chargeFillEl.className = 'charge-fill';
    chargeBar.appendChild(this.chargeFillEl);
    this.blastBtn.append(this.blastCdEl, chargeBar);
    this.blastBtn.addEventListener('click', () => this.cb.onSparkleBlast());

    this.shieldBtn = document.createElement('button');
    this.shieldBtn.type = 'button';
    this.shieldBtn.className = 'doodle-chip doodle-btn power-btn shield';
    this.shieldBtn.innerHTML = '<span>Bubble [E]</span>';
    this.shieldCdEl = document.createElement('span');
    this.shieldBtn.appendChild(this.shieldCdEl);
    this.shieldBtn.addEventListener('click', () => this.cb.onBubbleShield());

    this.starBtn = document.createElement('button');
    this.starBtn.type = 'button';
    this.starBtn.className = 'doodle-chip doodle-btn power-btn star';
    this.starBtn.innerHTML = '<span>Stars [R]</span>';
    this.starCdEl = document.createElement('span');
    this.starBtn.appendChild(this.starCdEl);
    this.starBtn.addEventListener('click', () => this.cb.onStarRain());

    this.dashBtn = document.createElement('button');
    this.dashBtn.type = 'button';
    this.dashBtn.className = 'doodle-chip doodle-btn power-btn dash';
    this.dashBtn.innerHTML = '<span>Dash [Shift]</span>';
    this.dashCdEl = document.createElement('span');
    this.dashBtn.appendChild(this.dashCdEl);
    this.dashBtn.addEventListener('click', () => this.cb.onDash());

    powersRow.append(this.blastBtn, this.shieldBtn, this.starBtn, this.dashBtn);

    this.buffsRowEl = document.createElement('div');
    this.buffsRowEl.className = 'buffs-row';

    // 7-Pocket Weapon Bar with crisp inline SVG doodle icons
    this.pocketsBar = document.createElement('div');
    this.pocketsBar.className = 'pockets-bar';
    for (const id of WEAPON_ORDER) {
      const spec = WEAPONS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pocket-btn';
      btn.style.background = spec.pocketColor;

      const keySpan = document.createElement('span');
      keySpan.className = 'pocket-key';
      keySpan.textContent = `[${spec.key}]`;

      const labelSpan = document.createElement('span');
      labelSpan.className = 'pocket-label';
      labelSpan.innerHTML = `${WEAPON_SVGS[id]}<span>${spec.label}</span>`;

      const ammoSpan = document.createElement('span');
      ammoSpan.className = 'pocket-ammo';

      btn.append(keySpan, labelSpan, ammoSpan);
      btn.addEventListener('click', () => this.cb.onSelectWeapon(id));
      this.pocketsBar.appendChild(btn);
      this.pocketButtons.set(id, { btn, ammoEl: ammoSpan });
    }

    // Title Overlay
    this.titleOverlay = document.createElement('div');
    this.titleOverlay.className = 'overlay title-pos';
    const titleCard = document.createElement('div');
    titleCard.className = 'overlay-card';
    titleCard.innerHTML = `
      <h1 class="overlay-title">Ivy Sparkle vs. Goofy Zombies</h1>
      <p class="overlay-sub">Unlock stronger weapons each round, fight goofy bosses, power up your pet &amp; collect stickers!</p>
      <div class="controls-grid">
        <span class="ctrl-pill">A/D Move</span>
        <span class="ctrl-pill">W Jump</span>
        <span class="ctrl-pill">Click Attack</span>
        <span class="ctrl-pill">1-7 Pockets</span>
        <span class="ctrl-pill">Space Blast</span>
        <span class="ctrl-pill">E Bubble</span>
        <span class="ctrl-pill">R Star Rain</span>
        <span class="ctrl-pill">Shift Dash</span>
      </div>
    `;
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'cta-btn';
    playBtn.textContent = 'Play!';
    playBtn.addEventListener('click', () => this.cb.onPlay());
    const tOutfitBtn = document.createElement('button');
    tOutfitBtn.type = 'button';
    tOutfitBtn.className = 'cta-btn secondary';
    tOutfitBtn.textContent = 'Dress & Wings';
    tOutfitBtn.addEventListener('click', () => this.toggleModal('outfit'));
    const tVoiceBtn = document.createElement('button');
    tVoiceBtn.type = 'button';
    tVoiceBtn.className = 'cta-btn pink';
    tVoiceBtn.textContent = 'My Voice';
    tVoiceBtn.addEventListener('click', () => this.toggleModal('voice'));
    titleCard.append(playBtn, tOutfitBtn, tVoiceBtn);
    this.titleOverlay.appendChild(titleCard);

    // Pause Overlay
    this.pauseOverlay = document.createElement('div');
    this.pauseOverlay.className = 'overlay';
    const pauseCard = document.createElement('div');
    pauseCard.className = 'overlay-card';
    pauseCard.innerHTML = `<h2 class="overlay-title">Paused!</h2><p class="overlay-sub">Take a quick sparkle breather.</p>`;
    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'cta-btn';
    resumeBtn.textContent = 'Keep Playing';
    resumeBtn.addEventListener('click', () => this.cb.onTogglePause());
    const restartFromPauseBtn = document.createElement('button');
    restartFromPauseBtn.type = 'button';
    restartFromPauseBtn.className = 'cta-btn secondary';
    restartFromPauseBtn.textContent = 'Restart Round 1';
    restartFromPauseBtn.addEventListener('click', () => this.cb.onRestartAll());
    pauseCard.append(resumeBtn, restartFromPauseBtn);
    this.pauseOverlay.appendChild(pauseCard);

    // Round Clear Overlay
    this.clearOverlay = document.createElement('div');
    this.clearOverlay.className = 'overlay';
    this.clearOverlay.style.cursor = 'pointer';
    this.clearOverlay.addEventListener('click', () => this.cb.onAdvanceRound());
    const clearCard = document.createElement('div');
    clearCard.className = 'banner-clear';
    this.clearTitleEl = document.createElement('h2');
    this.clearTitleEl.className = 'overlay-title';
    this.clearSubEl = document.createElement('p');
    this.clearSubEl.className = 'overlay-sub';
    this.clearSubEl.style.margin = '0';
    clearCard.append(this.clearTitleEl, this.clearSubEl);
    this.clearOverlay.appendChild(clearCard);

    // Retry Overlay
    this.retryOverlay = document.createElement('div');
    this.retryOverlay.className = 'overlay';
    const retryCard = document.createElement('div');
    retryCard.className = 'overlay-card';
    const rt = document.createElement('h2');
    rt.className = 'overlay-title';
    rt.textContent = 'Oops! Time for a breather!';
    this.retryStatsEl = document.createElement('p');
    this.retryStatsEl.className = 'overlay-sub';
    this.retryBtn = document.createElement('button');
    this.retryBtn.type = 'button';
    this.retryBtn.className = 'cta-btn';
    this.retryBtn.addEventListener('click', () => this.cb.onRetryRound());
    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.className = 'cta-btn secondary';
    restartBtn.textContent = 'Restart Round 1';
    restartBtn.addEventListener('click', () => this.cb.onRestartAll());
    retryCard.append(rt, this.retryStatsEl, this.retryBtn, restartBtn);
    this.retryOverlay.appendChild(retryCard);

    // Dress Customizer Modal
    this.outfitOverlay = document.createElement('div');
    this.outfitOverlay.className = 'overlay';
    const outfitCard = document.createElement('div');
    outfitCard.className = 'overlay-card';
    const oh = document.createElement('h2');
    oh.className = 'overlay-title';
    oh.textContent = 'Dress & Pockets!';
    const os = document.createElement('p');
    os.className = 'overlay-sub';
    os.textContent = 'Reach higher rounds to unlock more colors, wings & patterns!';
    this.outfitBodyEl = document.createElement('div');
    const oClose = document.createElement('button');
    oClose.type = 'button';
    oClose.className = 'cta-btn';
    oClose.textContent = 'Done!';
    oClose.addEventListener('click', () => this.toggleModal('none'));
    outfitCard.append(oh, os, this.outfitBodyEl, oClose);
    this.outfitOverlay.appendChild(outfitCard);

    // Voice Recorder Modal
    this.voiceOverlay = document.createElement('div');
    this.voiceOverlay.className = 'overlay';
    const voiceCard = document.createElement('div');
    voiceCard.className = 'overlay-card';
    const vh = document.createElement('h2');
    vh.className = 'overlay-title';
    vh.textContent = 'Record My Voice!';
    this.voiceStatusEl = document.createElement('p');
    this.voiceStatusEl.className = 'overlay-sub';
    this.voiceStatusEl.textContent = 'Tap Record for a fun 2-second clip (saved offline on this computer).';
    this.voiceBodyEl = document.createElement('div');
    const vReset = document.createElement('button');
    vReset.type = 'button';
    vReset.className = 'cta-btn secondary';
    vReset.textContent = 'Reset All';
    vReset.addEventListener('click', () => {
      this.voice.clearAll();
      this.voiceStatusEl.textContent = 'Reset to default game sounds.';
      this.renderVoiceRows();
    });
    const vClose = document.createElement('button');
    vClose.type = 'button';
    vClose.className = 'cta-btn';
    vClose.textContent = 'Done!';
    vClose.addEventListener('click', () => this.toggleModal('none'));
    voiceCard.append(vh, this.voiceStatusEl, this.voiceBodyEl, vReset, vClose);
    this.voiceOverlay.appendChild(voiceCard);

    // Sticker Book Modal
    this.stickersOverlay = document.createElement('div');
    this.stickersOverlay.className = 'overlay';
    const stickersCard = document.createElement('div');
    stickersCard.className = 'overlay-card';
    const sh = document.createElement('h2');
    sh.className = 'overlay-title';
    sh.textContent = 'Sticker Book!';
    const ss = document.createElement('p');
    ss.className = 'overlay-sub';
    ss.textContent = 'Earn doodle stickers by playing, dodging, and beating bosses!';
    this.stickersGridEl = document.createElement('div');
    this.stickersGridEl.className = 'stickers-grid';
    const sClose = document.createElement('button');
    sClose.type = 'button';
    sClose.className = 'cta-btn';
    sClose.textContent = 'Done!';
    sClose.addEventListener('click', () => this.toggleModal('none'));
    stickersCard.append(sh, ss, this.stickersGridEl, sClose);
    this.stickersOverlay.appendChild(stickersCard);

    this.stickerToastEl = document.createElement('div');
    this.stickerToastEl.className = 'sticker-toast';

    // Tablet multi-touch controls (auto-shown on touch devices, toggleable via Touch button)
    const makeHoldBtn = (label: string, cls: string, action: 'left' | 'right' | 'jump' | 'attack') => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `touch-btn ${cls}`;
      btn.textContent = label;
      const start = (e: Event) => {
        e.preventDefault();
        btn.classList.add('pressed');
        this.cb.onTouchState(action, true);
      };
      const end = (e: Event) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        this.cb.onTouchState(action, false);
      };
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointercancel', end);
      btn.addEventListener('pointerleave', end);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
      return btn;
    };

    this.touchLeftPad = document.createElement('div');
    this.touchLeftPad.className = 'touch-pad left';
    this.touchLeftPad.append(
      makeHoldBtn('◄', 'arrow', 'left'),
      makeHoldBtn('►', 'arrow', 'right'),
    );

    this.touchRightPad = document.createElement('div');
    this.touchRightPad.className = 'touch-pad right';
    this.touchRightPad.append(
      makeHoldBtn('Jump', 'jump', 'jump'),
      makeHoldBtn('Hit!', 'attack', 'attack'),
    );

    this.root.append(
      top,
      powersRow,
      this.buffsRowEl,
      this.stickerToastEl,
      this.touchLeftPad,
      this.touchRightPad,
      this.pocketsBar,
      this.titleOverlay,
      this.pauseOverlay,
      this.clearOverlay,
      this.retryOverlay,
      this.outfitOverlay,
      this.voiceOverlay,
      this.stickersOverlay,
    );
  }

  private toggleModal(target: 'none' | 'outfit' | 'voice' | 'stickers'): void {
    this.openModal = this.openModal === target ? 'none' : target;
    if (this.openModal === 'outfit') this.renderOutfitOptions();
    if (this.openModal === 'voice') this.renderVoiceRows();
    if (this.openModal === 'stickers') this.renderStickers();
    this.outfitOverlay.classList.toggle('visible', this.openModal === 'outfit');
    this.voiceOverlay.classList.toggle('visible', this.openModal === 'voice');
    this.stickersOverlay.classList.toggle('visible', this.openModal === 'stickers');
  }

  private renderOutfitOptions(): void {
    this.outfitBodyEl.innerHTML = '';

    const addSection = <T extends string>(
      title: string,
      items: readonly { id: T; label: string; swatch: string; unlockRound: number }[],
      selected: T,
      onPick: (id: T) => void,
    ) => {
      const h = document.createElement('div');
      h.className = 'custom-label';
      h.textContent = title;
      const row = document.createElement('div');
      row.className = 'custom-row';
      for (const item of items) {
        const locked = this.outfitBestRound < item.unlockRound;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `swatch-btn${selected === item.id ? ' selected' : ''}`;
        btn.disabled = locked;
        const dot = document.createElement('span');
        dot.className = 'swatch-dot';
        dot.style.background = item.swatch;
        const txt = document.createElement('span');
        txt.textContent = locked ? `${item.label} (R${item.unlockRound})` : item.label;
        btn.append(dot, txt);
        btn.addEventListener('click', () => {
          onPick(item.id);
          this.renderOutfitOptions();
        });
        row.appendChild(btn);
      }
      this.outfitBodyEl.append(h, row);
    };

    addSection('Dress Color', DRESS_OPTIONS, this.outfit.dress, (dress) => {
      this.outfit = { ...this.outfit, dress };
      this.cb.onOutfitChange(this.outfit);
    });
    addSection('Hair & Wings', ACCESSORY_OPTIONS, this.outfit.accessory, (accessory) => {
      this.outfit = { ...this.outfit, accessory };
      this.cb.onOutfitChange(this.outfit);
    });
    addSection('Pocket Pattern', PATTERN_OPTIONS, this.outfit.pattern, (pattern) => {
      this.outfit = { ...this.outfit, pattern };
      this.cb.onOutfitChange(this.outfit);
    });
    addSection('Pet Sidekick', PET_OPTIONS, this.outfit.pet, (pet) => {
      this.outfit = { ...this.outfit, pet };
      this.cb.onOutfitChange(this.outfit);
    });
  }

  private renderStickers(unlocked: readonly StickerId[] = this.lastUnlockedStickers): void {
    this.stickersGridEl.innerHTML = '';
    for (const def of STICKER_DEFS) {
      const has = unlocked.includes(def.id);
      const cell = document.createElement('div');
      cell.className = `sticker-cell${has ? '' : ' locked'}`;
      cell.style.background = has ? def.color : '#f1f3f5';
      cell.innerHTML = `${STICKER_SVGS[def.id]}<div>${def.label}</div><div class="sticker-hint">${has ? 'Earned!' : def.hint}</div>`;
      this.stickersGridEl.appendChild(cell);
    }
  }

  private renderVoiceRows(): void {
    this.voiceBodyEl.innerHTML = '';
    for (const slot of VOICE_SLOTS) {
      const row = document.createElement('div');
      row.className = 'voice-row';
      const label = document.createElement('span');
      label.textContent = `${slot.label} ${this.voice.hasClip(slot.id) ? '(Saved)' : ''}`;
      const btns = document.createElement('div');

      const recBtn = document.createElement('button');
      recBtn.type = 'button';
      recBtn.className = 'cta-btn pink';
      recBtn.textContent = this.voice.isRecording(slot.id) ? 'Recording...' : 'Record';
      recBtn.addEventListener('click', () => {
        this.voiceStatusEl.textContent = `Recording ${slot.label}... say it now!`;
        recBtn.textContent = 'Recording...';
        void this.voice.record(slot.id, (_ok, msg) => {
          this.voiceStatusEl.textContent = msg;
          this.renderVoiceRows();
        });
      });

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'cta-btn secondary';
      playBtn.textContent = 'Test';
      playBtn.disabled = !this.voice.hasClip(slot.id);
      playBtn.addEventListener('click', () => this.voice.play(slot.id, false));

      btns.append(recBtn, playBtn);
      row.append(label, btns);
      this.voiceBodyEl.appendChild(row);
    }
  }

  public update(state: GameState, muted: boolean, musicOn = true): void {
    const p = state.player;
    this.outfitBestRound = Math.max(this.outfitBestRound, state.bestRound);
    this.lastUnlockedStickers = state.unlockedStickers;
    this.lastMode = state.mode;
    const hearts = Math.ceil(p.hp / PLAYER_CFG.heartHp);
    const maxHearts = Math.floor(p.maxHp / PLAYER_CFG.heartHp);
    const remain = state.spawnQueue.length + state.zombies.length;
    const blastCd = Math.ceil(p.sparkleBlastCooldown);
    const shieldCd = Math.ceil(p.bubbleShieldCooldown);
    const starCd = Math.ceil(p.starRainCooldown);
    const dashCd = Math.ceil(p.dashCooldown);
    const charge = Math.round(p.sparkleCharge);
    const buffsKey = `${Math.ceil(p.magnetTimer)}:${Math.ceil(p.turboTimer)}:${Math.ceil(p.megaHammerTimer)}:${Math.ceil(p.superPetTimer)}`;
    const ammoKey = WEAPON_ORDER.map((id) => {
      const a = p.ammo[id];
      return `${a.ammo}:${a.reloadTimer > 0 ? Math.ceil(a.reloadTimer * 10) : 0}`;
    }).join(',');
    const nextUnlock = weaponUnlockedOnRound(state.round + 1);
    const unlockMsg = nextUnlock ? ` · Next: UNLOCK ${WEAPONS[nextUnlock].label} [${WEAPONS[nextUnlock].key}]!` : '';
    const clearSub =
      (p.hp < p.maxHp
        ? '+1 Bonus Heart!'
        : 'Full hearts!') + unlockMsg + ' Click or Enter...';
    const toastId = state.stickerToast?.id ?? '';

    const key = [
      state.mode, hearts, state.points, state.round, state.weaponTier, remain, state.bestPoints, state.bestRound,
      p.activeWeapon, blastCd, shieldCd, starCd, dashCd, p.bubbleShieldTimer > 0 ? 1 : 0,
      charge, buffsKey, muted ? 1 : 0, musicOn ? 1 : 0, ammoKey, clearSub, this.openModal,
      state.unlockedStickers.length, toastId,
    ].join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.heartsEl.textContent = '♥'.repeat(Math.max(0, hearts)) + '♡'.repeat(Math.max(0, maxHearts - hearts));
    this.heartsEl.style.color = '#e64980';
    this.pointsEl.textContent = state.weaponTier > 1 ? `Points: ${state.points} ★${state.weaponTier}` : `Points: ${state.points}`;
    this.roundEl.textContent = `R${state.round} ${levelNameForRound(state.round)}`;
    this.remainEl.textContent = state.mode === 'playing' ? `(${remain} left)` : '';
    this.bestEl.textContent = `Best: ${state.bestPoints} (R${state.bestRound})`;
    this.stickersBtn.textContent = `Stickers ${state.unlockedStickers.length}/${STICKER_DEFS.length}`;
    this.musicBtn.textContent = musicOn ? '♪ On' : '♪ Off';
    this.musicBtn.style.opacity = musicOn ? '1' : '0.55';
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
    this.pauseBtn.textContent = state.mode === 'paused' ? '▶' : '⏸';

    this.blastBtn.classList.toggle('cooling', blastCd > 0);
    this.blastCdEl.textContent = blastCd > 0 ? `${blastCd}s` : 'Ready';
    this.chargeFillEl.style.width = `${blastCd > 0 ? charge : 100}%`;

    this.shieldBtn.classList.toggle('cooling', shieldCd > 0 && p.bubbleShieldTimer <= 0);
    this.shieldCdEl.textContent = p.bubbleShieldTimer > 0 ? 'ON!' : shieldCd > 0 ? `${shieldCd}s` : 'Ready';

    this.starBtn.classList.toggle('cooling', starCd > 0);
    this.starCdEl.textContent = starCd > 0 ? `${starCd}s` : 'Ready';

    this.dashBtn.classList.toggle('cooling', dashCd > 0);
    this.dashCdEl.textContent = dashCd > 0 ? `${dashCd}s` : 'Ready';

    const buffs: string[] = [];
    if (p.magnetTimer > 0) buffs.push(`Magnet ${Math.ceil(p.magnetTimer)}s`);
    if (p.turboTimer > 0) buffs.push(`Turbo ${Math.ceil(p.turboTimer)}s`);
    if (p.megaHammerTimer > 0) buffs.push(`Mega Power ${Math.ceil(p.megaHammerTimer)}s`);
    if (p.superPetTimer > 0) buffs.push(`Super Pet ${Math.ceil(p.superPetTimer)}s`);
    this.buffsRowEl.innerHTML = buffs.map((b) => `<span class="buff-pill">${b}</span>`).join('');

    for (const id of WEAPON_ORDER) {
      const entry = this.pocketButtons.get(id)!;
      const spec = WEAPONS[id];
      const unlocked = isWeaponUnlocked(state.round, id);
      entry.btn.disabled = !unlocked;
      entry.btn.classList.toggle('locked', !unlocked);
      entry.btn.classList.toggle('active', unlocked && p.activeWeapon === id);
      if (!unlocked) {
        entry.ammoEl.textContent = `🔒 R${spec.unlockRound}`;
      } else if (spec.kind === 'ranged') {
        const a = p.ammo[id];
        entry.ammoEl.textContent = a.reloadTimer > 0 ? 'Reload...' : `${a.ammo}/${spec.clipSize}`;
      } else if (spec.kind === 'boomerang') {
        entry.ammoEl.textContent = 'Returns';
      } else {
        entry.ammoEl.textContent = 'Melee';
      }
    }

    const powersEl = document.getElementById('powers-row');
    if (powersEl) powersEl.classList.toggle('hidden', state.mode === 'title');
    this.pocketsBar.classList.toggle('hidden', state.mode === 'title');
    this.titleOverlay.classList.toggle('visible', state.mode === 'title' && this.openModal === 'none');
    this.pauseOverlay.classList.toggle('visible', state.mode === 'paused' && this.openModal === 'none');
    this.clearOverlay.classList.toggle('visible', state.mode === 'round_clear' && this.openModal === 'none');
    this.clearTitleEl.textContent = `Round ${state.round} Complete!`;
    this.clearSubEl.textContent = clearSub;
    this.retryOverlay.classList.toggle('visible', state.mode === 'retry' && this.openModal === 'none');
    this.retryBtn.textContent = `Retry Round ${state.round}`;
    this.retryStatsEl.textContent = `Points saved for Round ${state.round}: ${state.roundStartPoints} · Best: ${state.bestPoints} (R${state.bestRound})`;
    this.outfitOverlay.classList.toggle('visible', this.openModal === 'outfit');
    this.voiceOverlay.classList.toggle('visible', this.openModal === 'voice');
    this.stickersOverlay.classList.toggle('visible', this.openModal === 'stickers');
    this.syncTouchVisibility(state.mode);
    if (this.openModal === 'stickers') this.renderStickers(state.unlockedStickers);

    if (state.stickerToast) {
      const def = STICKER_DEFS.find((s) => s.id === state.stickerToast!.id);
      if (def) {
        this.stickerToastEl.innerHTML = `${STICKER_SVGS[def.id]}<span>New Sticker: ${def.label}</span>`;
        this.stickerToastEl.classList.add('visible');
      }
    } else {
      this.stickerToastEl.classList.remove('visible');
    }
  }
}
