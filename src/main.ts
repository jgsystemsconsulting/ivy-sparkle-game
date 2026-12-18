import { GameAudio } from './audio.ts';
import { GameHud } from './hud.ts';
import {
  createInitialState,
  restartFromRoundOne,
  retryCurrentRound,
  selectWeapon,
  startGame,
  stepGame,
  togglePause,
} from './logic.ts';
import { GameRenderer } from './renderer.ts';
import {
  ACCESSORY_OPTIONS,
  ARENA,
  DEFAULT_OUTFIT,
  DRESS_OPTIONS,
  emptyInput,
  PATTERN_OPTIONS,
  PET_OPTIONS,
  STICKER_DEFS,
  type OutfitConfig,
  type StickerId,
  type WeaponId,
} from './types.ts';
import { VoiceBank } from './voice.ts';

const STORAGE_KEY = 'ivy-sparkle-best-v1';
const OUTFIT_KEY = 'ivy-sparkle-outfit-v1';
const STICKERS_KEY = 'ivy-sparkle-stickers-v1';
const MUSIC_KEY = 'ivy-sparkle-music-v1';

interface SavedStats {
  bestPoints: number;
  bestRound: number;
}

function loadSavedStats(): SavedStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestPoints: 0, bestRound: 1 };
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    const bestPoints =
      typeof parsed.bestPoints === 'number' && Number.isFinite(parsed.bestPoints)
        ? Math.max(0, Math.floor(parsed.bestPoints))
        : 0;
    const bestRound =
      typeof parsed.bestRound === 'number' && Number.isFinite(parsed.bestRound)
        ? Math.max(1, Math.floor(parsed.bestRound))
        : 1;
    return { bestPoints, bestRound };
  } catch {
    return { bestPoints: 0, bestRound: 1 };
  }
}

function saveStats(bestPoints: number, bestRound: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ bestPoints, bestRound }));
  } catch {
    // Ignore restricted file:// storage errors
  }
}

function loadOutfit(): OutfitConfig {
  try {
    const raw = window.localStorage.getItem(OUTFIT_KEY);
    if (!raw) return { ...DEFAULT_OUTFIT };
    const parsed = JSON.parse(raw) as Partial<OutfitConfig>;
    const dress = DRESS_OPTIONS.some((d) => d.id === parsed.dress) ? parsed.dress! : DEFAULT_OUTFIT.dress;
    const accessory = ACCESSORY_OPTIONS.some((a) => a.id === parsed.accessory)
      ? parsed.accessory!
      : DEFAULT_OUTFIT.accessory;
    const pattern = PATTERN_OPTIONS.some((p) => p.id === parsed.pattern)
      ? parsed.pattern!
      : DEFAULT_OUTFIT.pattern;
    const pet = PET_OPTIONS.some((p) => p.id === parsed.pet) ? parsed.pet! : DEFAULT_OUTFIT.pet;
    return { dress, accessory, pattern, pet };
  } catch {
    return { ...DEFAULT_OUTFIT };
  }
}

function saveOutfit(outfit: OutfitConfig): void {
  try {
    window.localStorage.setItem(OUTFIT_KEY, JSON.stringify(outfit));
  } catch {
    // Ignore storage errors
  }
}

function loadStickers(): StickerId[] {
  try {
    const raw = window.localStorage.getItem(STICKERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(STICKER_DEFS.map((s) => s.id));
    return parsed.filter((id): id is StickerId => typeof id === 'string' && valid.has(id as StickerId));
  } catch {
    return [];
  }
}

function saveStickers(ids: readonly StickerId[]): void {
  try {
    window.localStorage.setItem(STICKERS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage errors
  }
}

function loadMusicEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(MUSIC_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

function saveMusicEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(MUSIC_KEY, on ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;

const initial = loadSavedStats();
const initialStickers = loadStickers();
let lastSavedStickerCount = initialStickers.length;
let currentOutfit = loadOutfit();
const state = createInitialState(initial.bestPoints, initial.bestRound, initialStickers);
const renderer = new GameRenderer(canvas);
const voice = new VoiceBank();
const audio = new GameAudio(voice, loadMusicEnabled());

let lastSavedPoints = state.bestPoints;
let lastSavedRound = state.bestRound;

const pressed = new Set<string>();
const touchState = { left: false, right: false, jump: false, attack: false };
let mouseDown = false;
let pendingAttack = false;
let mouseAimX: number | null = null;
let pendingSparkleBlast = false;
let pendingBubbleShield = false;
let pendingStarRain = false;
let pendingDash = false;
let pendingSelectWeapon: WeaponId | null = null;
let pendingCycleWeapon: 1 | -1 | 0 = 0;
let pendingAdvance = false;

const WEAPON_KEYS: Record<string, WeaponId> = {
  Digit1: 'axe',
  Digit2: 'knife',
  Digit3: 'hammer',
  Digit4: 'pistol',
  Digit5: 'rifle',
  Digit6: 'confetti',
  Digit7: 'boomerang',
};

const hud = new GameHud(
  hudRoot,
  {
    onPlay: () => {
      audio.unlock();
      startGame(state);
    },
    onRetryRound: () => {
      audio.unlock();
      retryCurrentRound(state);
    },
    onRestartAll: () => {
      audio.unlock();
      restartFromRoundOne(state);
    },
    onTogglePause: () => {
      audio.unlock();
      togglePause(state);
    },
    onToggleMute: () => {
      audio.unlock();
      audio.toggleMute();
    },
    onToggleMusic: () => {
      audio.unlock();
      const on = audio.toggleMusic();
      saveMusicEnabled(on);
    },
    onSelectWeapon: (weapon) => {
      audio.unlock();
      pendingSelectWeapon = weapon;
    },
    onSparkleBlast: () => {
      audio.unlock();
      pendingSparkleBlast = true;
    },
    onBubbleShield: () => {
      audio.unlock();
      pendingBubbleShield = true;
    },
    onStarRain: () => {
      audio.unlock();
      pendingStarRain = true;
    },
    onDash: () => {
      audio.unlock();
      pendingDash = true;
    },
    onAdvanceRound: () => {
      audio.unlock();
      pendingAdvance = true;
    },
    onOutfitChange: (next) => {
      currentOutfit = { ...next };
      saveOutfit(currentOutfit);
      hud.setOutfit(currentOutfit);
    },
    onTouchState: (action, active) => {
      audio.unlock();
      touchState[action] = active;
      if (active && (action === 'left' || action === 'right')) {
        mouseAimX = null;
      }
      if (active && action === 'attack') {
        pendingAttack = true;
      }
    },
  },
  voice,
  currentOutfit,
);

function clearInputs(): void {
  pressed.clear();
  touchState.left = false;
  touchState.right = false;
  touchState.jump = false;
  touchState.attack = false;
  mouseDown = false;
  pendingAttack = false;
}

window.addEventListener('blur', clearInputs);

window.addEventListener('keydown', (e) => {
  if (
    e.code === 'Space' ||
    e.code === 'ArrowUp' ||
    e.code === 'ArrowDown' ||
    e.code === 'ArrowLeft' ||
    e.code === 'ArrowRight'
  ) {
    e.preventDefault();
  }

  audio.unlock();

  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!e.repeat) togglePause(state);
    return;
  }

  if (e.code === 'Enter') {
    if (e.repeat) return;
    if (state.mode === 'title') startGame(state);
    else if (state.mode === 'round_clear') pendingAdvance = true;
    else if (state.mode === 'retry') retryCurrentRound(state);
    return;
  }

  if (e.code in WEAPON_KEYS) {
    pendingSelectWeapon = WEAPON_KEYS[e.code];
    return;
  }

  if (e.code === 'Space' || e.code === 'KeyQ') {
    if (!e.repeat) pendingSparkleBlast = true;
    return;
  }

  if (e.code === 'KeyE') {
    if (!e.repeat) pendingBubbleShield = true;
    return;
  }

  if (e.code === 'KeyR') {
    if (!e.repeat) pendingStarRain = true;
    return;
  }

  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    if (!e.repeat) pendingDash = true;
    return;
  }

  // F-14 fix: only clear mouse aim on fresh keypress, never on OS key-repeat!
  if (
    !e.repeat &&
    (e.code === 'KeyA' || e.code === 'ArrowLeft' || e.code === 'KeyD' || e.code === 'ArrowRight')
  ) {
    mouseAimX = null;
  }

  pressed.add(e.code);
});

window.addEventListener('keyup', (e) => {
  pressed.delete(e.code);
});

function updateMouseAim(clientX: number): void {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  const rel = (clientX - rect.left) / rect.width;
  mouseAimX = Math.max(0, Math.min(ARENA.width, rel * ARENA.width));
}

canvas.addEventListener('mousemove', (e) => updateMouseAim(e.clientX));

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  audio.unlock();
  updateMouseAim(e.clientX);
  mouseDown = true;
  pendingAttack = true;
  if (state.mode === 'round_clear') pendingAdvance = true;
});

window.addEventListener('pointerup', () => {
  mouseDown = false;
});
window.addEventListener('pointercancel', () => {
  mouseDown = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener(
  'wheel',
  (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    pendingCycleWeapon = e.deltaY > 0 ? 1 : -1;
  },
  { passive: false },
);

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;

  const input = emptyInput();
  input.left = pressed.has('KeyA') || pressed.has('ArrowLeft') || touchState.left;
  input.right = pressed.has('KeyD') || pressed.has('ArrowRight') || touchState.right;
  input.jump = pressed.has('KeyW') || pressed.has('ArrowUp') || touchState.jump;
  input.attack = mouseDown || pendingAttack || touchState.attack || pressed.has('KeyJ') || pressed.has('KeyF');
  input.aimX = mouseAimX;
  input.sparkleBlast = pendingSparkleBlast;
  input.bubbleShield = pendingBubbleShield;
  input.starRain = pendingStarRain;
  input.dash = pendingDash;
  input.selectWeapon = pendingSelectWeapon;
  input.cycleWeapon = pendingCycleWeapon;
  input.advance = pendingAdvance;

  pendingAttack = false;
  pendingSparkleBlast = false;
  pendingBubbleShield = false;
  pendingStarRain = false;
  pendingDash = false;
  pendingSelectWeapon = null;
  pendingCycleWeapon = 0;
  pendingAdvance = false;

  if (input.selectWeapon && state.mode === 'paused') {
    selectWeapon(state, input.selectWeapon);
    audio.playEvents(state.events);
    state.events = [];
    input.selectWeapon = null;
  }

  stepGame(state, input, dt);
  audio.tickMusic(dt, state.mode === 'playing' || state.mode === 'round_clear');
  audio.playEvents(state.events);

  if (state.bestPoints !== lastSavedPoints || state.bestRound !== lastSavedRound) {
    lastSavedPoints = state.bestPoints;
    lastSavedRound = state.bestRound;
    saveStats(lastSavedPoints, lastSavedRound);
  }
  if (state.unlockedStickers.length !== lastSavedStickerCount) {
    lastSavedStickerCount = state.unlockedStickers.length;
    saveStickers(state.unlockedStickers);
  }

  renderer.render(state, currentOutfit);
  hud.update(state, audio.isMuted(), audio.isMusicEnabled());

  window.requestAnimationFrame(frame);
}

renderer.render(state, currentOutfit);
hud.update(state, audio.isMuted(), audio.isMusicEnabled());
window.requestAnimationFrame(frame);
