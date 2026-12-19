export type GameMode = 'title' | 'playing' | 'paused' | 'round_clear' | 'retry';

export type WeaponId = 'axe' | 'knife' | 'hammer' | 'pistol' | 'rifle' | 'confetti' | 'boomerang';

export type ZombieVariant = 'walker' | 'hopper' | 'chunky' | 'boss';

export type ZombieAiState = 'walk' | 'windup' | 'punch' | 'slam_windup' | 'slam' | 'recover' | 'stunned';

export type PickupKind = 'health' | 'magnet' | 'turbo' | 'mega' | 'pet_super' | 'pet_heal';

export type VoiceClipId = 'haaa_yaa' | 'poof' | 'round_clear';

export type DressColorId = 'lilac' | 'mint' | 'bubblegum' | 'sunshine' | 'sky' | 'galaxy';
export type AccessoryId = 'star' | 'bow' | 'tiara' | 'wings' | 'crown';
export type PocketPatternId = 'solid' | 'polka' | 'stars' | 'stripes';
export type PetKind = 'cat' | 'puppy' | 'unicorn';

export type StickerId =
  | 'first_poof'
  | 'pocket_pro'
  | 'bubble_popper'
  | 'dodger'
  | 'clean_sweep'
  | 'boss_buster'
  | 'star_caller'
  | 'round_five';

export interface StickerDef {
  readonly id: StickerId;
  readonly label: string;
  readonly hint: string;
  readonly color: string;
}

export const STICKER_DEFS: readonly StickerDef[] = [
  { id: 'first_poof', label: 'First Poof!', hint: 'Defeat 1 goofy zombie', color: '#ffd6e7' },
  { id: 'pocket_pro', label: 'Pocket Pro', hint: 'Use all 7 pocket weapons', color: '#ede0ff' },
  { id: 'bubble_popper', label: 'Bubble Popper', hint: 'Pop 5 floating bubbles', color: '#c3fae8' },
  { id: 'dodger', label: 'Ninja Sparkle', hint: 'Block/dash past 3 punches', color: '#d0ebff' },
  { id: 'clean_sweep', label: 'Untouched!', hint: 'Clear a round with 0 hits', color: '#fff3bf' },
  { id: 'boss_buster', label: 'Boss Buster', hint: 'Beat a Party-Hat King', color: '#ffe3ec' },
  { id: 'star_caller', label: 'Star Caller', hint: 'Use all 4 sparkle powers', color: '#fff9db' },
  { id: 'round_five', label: 'Sparkle Star', hint: 'Reach Round 5', color: '#e5dbff' },
];

export interface OutfitConfig {
  dress: DressColorId;
  accessory: AccessoryId;
  pattern: PocketPatternId;
  pet: PetKind;
}

export interface CosmeticOption<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly swatch: string;
  readonly unlockRound: number;
}

export const DRESS_OPTIONS: readonly CosmeticOption<DressColorId>[] = [
  { id: 'lilac', label: 'Lilac', swatch: '#f3d9fa', unlockRound: 1 },
  { id: 'mint', label: 'Mint', swatch: '#d3f9d8', unlockRound: 1 },
  { id: 'bubblegum', label: 'Bubblegum', swatch: '#ffd6e7', unlockRound: 2 },
  { id: 'sunshine', label: 'Sunshine', swatch: '#fff3bf', unlockRound: 3 },
  { id: 'sky', label: 'Sky Blue', swatch: '#d0ebff', unlockRound: 4 },
  { id: 'galaxy', label: 'Galaxy', swatch: '#c5b8f5', unlockRound: 5 },
];

export const ACCESSORY_OPTIONS: readonly CosmeticOption<AccessoryId>[] = [
  { id: 'star', label: 'Star Clip', swatch: '#ffd166', unlockRound: 1 },
  { id: 'bow', label: 'Ribbon Bow', swatch: '#ff8cc6', unlockRound: 1 },
  { id: 'tiara', label: 'Sparkle Tiara', swatch: '#72efdd', unlockRound: 2 },
  { id: 'wings', label: 'Fairy Wings', swatch: '#e5dbff', unlockRound: 3 },
  { id: 'crown', label: 'Star Crown', swatch: '#fcc419', unlockRound: 4 },
];

export const PATTERN_OPTIONS: readonly CosmeticOption<PocketPatternId>[] = [
  { id: 'solid', label: 'Plain Stitch', swatch: '#ffffff', unlockRound: 1 },
  { id: 'polka', label: 'Polka Dots', swatch: '#ffdeeb', unlockRound: 1 },
  { id: 'stars', label: 'Tiny Stars', swatch: '#fff3bf', unlockRound: 2 },
  { id: 'stripes', label: 'Candy Stripes', swatch: '#d0ebff', unlockRound: 3 },
];

export const PET_OPTIONS: readonly CosmeticOption<PetKind>[] = [
  { id: 'cat', label: 'Kitty', swatch: '#ffe3ec', unlockRound: 1 },
  { id: 'puppy', label: 'Puppy', swatch: '#ffe8cc', unlockRound: 1 },
  { id: 'unicorn', label: 'Unicorn', swatch: '#e5dbff', unlockRound: 2 },
];

export const DEFAULT_OUTFIT: OutfitConfig = {
  dress: 'lilac',
  accessory: 'star',
  pattern: 'solid',
  pet: 'cat',
};

export interface ArenaConfig {
  readonly width: number;
  readonly height: number;
  readonly groundY: number;
  readonly minX: number;
  readonly maxX: number;
}

export const ARENA: ArenaConfig = {
  width: 1280,
  height: 720,
  groundY: 590,
  minX: 64,
  maxX: 1216,
};

export const PLAYER_CFG = {
  width: 56,
  height: 96,
  moveSpeed: 340,
  turboSpeedMultiplier: 1.38,
  dashSpeed: 760,
  dashDuration: 0.22,
  dashInvuln: 0.3,
  jumpVelocity: -610,
  gravity: 1500,
  maxHp: 100,
  heartHp: 20,
  invulnDuration: 0.9,
} as const;

export interface WeaponSpec {
  readonly id: WeaponId;
  readonly key: string;
  readonly label: string;
  readonly kind: 'melee' | 'ranged' | 'boomerang';
  readonly damage: number;
  readonly range: number;
  readonly cooldown: number;
  readonly knockback: number;
  readonly stun: number;
  readonly swingDuration: number;
  readonly projectileSpeed: number;
  readonly pierce: number;
  readonly clipSize: number;
  readonly reloadDuration: number;
  readonly pellets: number;
  readonly unlockRound: number;
  readonly pocketColor: string;
  readonly accentColor: string;
}

export const LEVEL_NAMES: Readonly<Record<number, string>> = {
  1: 'Morning Meadow',
  2: 'Bouncy Park',
  3: 'Hammer Gate (Boss!)',
  4: 'Peach Dusk',
  5: 'Blaster Lane',
  6: 'Lavender King (Boss!)',
  7: 'Rifle Ridge',
  9: 'Confetti Skies (Boss!)',
  11: 'Rainbow Peak',
};

export function levelNameForRound(round: number): string {
  if (round in LEVEL_NAMES) return LEVEL_NAMES[round];
  return round % 3 === 0 ? 'Rainbow Crown (Boss!)' : 'Rainbow Dawn';
}

export const WEAPON_ORDER: readonly WeaponId[] = [
  'axe',
  'knife',
  'hammer',
  'pistol',
  'rifle',
  'confetti',
  'boomerang',
];

export const WEAPONS: Readonly<Record<WeaponId, WeaponSpec>> = {
  axe: {
    id: 'axe',
    key: '1',
    label: 'Axe',
    kind: 'melee',
    damage: 34,
    range: 125,
    cooldown: 0.52,
    knockback: 220,
    stun: 0.18,
    swingDuration: 0.24,
    projectileSpeed: 0,
    pierce: 0,
    clipSize: 0,
    reloadDuration: 0,
    pellets: 0,
    unlockRound: 1,
    pocketColor: '#ffd6e7',
    accentColor: '#9d7fe8',
  },
  knife: {
    id: 'knife',
    key: '2',
    label: 'Knife',
    kind: 'melee',
    damage: 18,
    range: 82,
    cooldown: 0.22,
    knockback: 90,
    stun: 0.08,
    swingDuration: 0.13,
    projectileSpeed: 0,
    pierce: 0,
    clipSize: 0,
    reloadDuration: 0,
    pellets: 0,
    unlockRound: 1,
    pocketColor: '#d9f0ff',
    accentColor: '#48a9e6',
  },
  hammer: {
    id: 'hammer',
    key: '3',
    label: 'Hammer',
    kind: 'melee',
    damage: 48,
    range: 112,
    cooldown: 0.72,
    knockback: 380,
    stun: 0.6,
    swingDuration: 0.28,
    projectileSpeed: 0,
    pierce: 0,
    clipSize: 0,
    reloadDuration: 0,
    pellets: 0,
    unlockRound: 3,
    pocketColor: '#fff0bf',
    accentColor: '#f5a623',
  },
  pistol: {
    id: 'pistol',
    key: '4',
    label: 'Pistol',
    kind: 'ranged',
    damage: 24,
    range: 920,
    cooldown: 0.28,
    knockback: 140,
    stun: 0.08,
    swingDuration: 0.14,
    projectileSpeed: 900,
    pierce: 1,
    clipSize: 8,
    reloadDuration: 0.8,
    pellets: 1,
    unlockRound: 5,
    pocketColor: '#e2f9d6',
    accentColor: '#56c271',
  },
  rifle: {
    id: 'rifle',
    key: '5',
    label: 'Rifle',
    kind: 'ranged',
    damage: 32,
    range: 1180,
    cooldown: 0.44,
    knockback: 210,
    stun: 0.12,
    swingDuration: 0.18,
    projectileSpeed: 1250,
    pierce: 3,
    clipSize: 10,
    reloadDuration: 1.1,
    pellets: 1,
    unlockRound: 7,
    pocketColor: '#ede0ff',
    accentColor: '#8d5cf6',
  },
  confetti: {
    id: 'confetti',
    key: '6',
    label: 'Confetti',
    kind: 'ranged',
    damage: 14,
    range: 420,
    cooldown: 0.56,
    knockback: 240,
    stun: 0.14,
    swingDuration: 0.2,
    projectileSpeed: 760,
    pierce: 1,
    clipSize: 5,
    reloadDuration: 0.95,
    pellets: 5,
    unlockRound: 9,
    pocketColor: '#ffe3ec',
    accentColor: '#e64980',
  },
  boomerang: {
    id: 'boomerang',
    key: '7',
    label: 'Boomer',
    kind: 'boomerang',
    damage: 26,
    range: 410,
    cooldown: 0.5,
    knockback: 180,
    stun: 0.2,
    swingDuration: 0.2,
    projectileSpeed: 680,
    pierce: 99,
    clipSize: 0,
    reloadDuration: 0,
    pellets: 1,
    unlockRound: 11,
    pocketColor: '#fff4d6',
    accentColor: '#fab005',
  },
};

export const POWERS = {
  sparkleBlast: {
    cooldown: 8.0,
    radius: 240,
    damage: 25,
    knockback: 460,
    stun: 1.0,
    chargePerHit: 8,
    chargePerDefeat: 22,
  },
  bubbleShield: {
    cooldown: 12.0,
    duration: 3.5,
    bounceKnockback: 340,
    bounceStun: 0.7,
  },
  starRain: {
    cooldown: 14.0,
    dropCount: 9,
    damage: 34,
    knockback: 260,
    stun: 0.65,
    spawnWindow: 1.25,
  },
  dash: {
    cooldown: 3.5,
  },
} as const;

export interface ZombieVariantSpec {
  readonly variant: ZombieVariant;
  readonly width: number;
  readonly height: number;
  readonly hp: number;
  readonly speed: number;
  readonly shirtColor: string;
  readonly skinColor: string;
  readonly hatColor: string | null;
  readonly hopVelocity: number;
  readonly guaranteedBubble: boolean;
}

export const ZOMBIE_VARIANTS: Readonly<Record<ZombieVariant, ZombieVariantSpec>> = {
  walker: {
    variant: 'walker',
    width: 52,
    height: 92,
    hp: 40,
    speed: 78,
    shirtColor: '#98d8c8',
    skinColor: '#b9e4b0',
    hatColor: null,
    hopVelocity: 0,
    guaranteedBubble: false,
  },
  hopper: {
    variant: 'hopper',
    width: 48,
    height: 86,
    hp: 35,
    speed: 108,
    shirtColor: '#c9b6f0',
    skinColor: '#c5e8b7',
    hatColor: '#ffe082',
    hopVelocity: -360,
    guaranteedBubble: false,
  },
  chunky: {
    variant: 'chunky',
    width: 68,
    height: 112,
    hp: 95,
    speed: 60,
    shirtColor: '#f7c59f',
    skinColor: '#a6d9a0',
    hatColor: '#ff9ec4',
    hopVelocity: 0,
    guaranteedBubble: true,
  },
  boss: {
    variant: 'boss',
    width: 96,
    height: 152,
    hp: 260,
    speed: 52,
    shirtColor: '#d0bfff',
    skinColor: '#96e6a1',
    hatColor: '#ffd166',
    hopVelocity: -460,
    guaranteedBubble: true,
  },
};

export const ZOMBIE_COMBAT = {
  maxActive: 12,
  windupTriggerX: 76,
  windupTriggerY: 60,
  windupDuration: 0.55,
  punchDuration: 0.18,
  punchReachX: 90,
  punchReachY: 64,
  punchDamage: 20,
  punchPlayerKnockback: 220,
  recoverDuration: 0.65,
  slamTriggerX: 210,
  slamWindupDuration: 0.85,
  slamRadius: 165,
  speedPerRound: 6,
  maxBonusSpeed: 72,
  hpPerRound: 0.15,
  maxHpBonus: 3.0,
} as const;

export const BUBBLE_CFG = {
  maxActive: 4,
  baseDropChance: 0.3,
  lowHpThreshold: 40,
  lowHpDropChance: 0.6,
  powerupDropChance: 0.16,
  lifespan: 10.0,
  warnTime: 2.5,
  pickupRadius: 56,
  healAmount: 20,
  magnetDuration: 6.5,
  turboDuration: 7.0,
  megaDuration: 6.5,
  superPetDuration: 8.0,
  skyDropMinInterval: 9.5,
  skyDropMaxInterval: 13.5,
} as const;

export const ROUND_CFG = {
  clearBannerDuration: 2.2,
  pageFlipDuration: 0.55,
  baseSpawnInterval: 1.2,
  minSpawnInterval: 0.45,
  spawnIntervalStep: 0.08,
} as const;

export interface WeaponAmmoState {
  ammo: number;
  reloadTimer: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  activeWeapon: WeaponId;
  attackCooldown: number;
  swingTimer: number;
  swingWeapon: WeaponId;
  swingHitIds: number[];
  pocketFlashTimer: number;
  pocketFlashWeapon: WeaponId;
  sparkleBlastCooldown: number;
  sparkleBlastFlash: number;
  sparkleCharge: number;
  bubbleShieldCooldown: number;
  bubbleShieldTimer: number;
  starRainCooldown: number;
  dashCooldown: number;
  dashTimer: number;
  dashDir: 1 | -1;
  magnetTimer: number;
  turboTimer: number;
  megaHammerTimer: number;
  superPetTimer: number;
  walkPhase: number;
  ammo: Record<WeaponId, WeaponAmmoState>;
}

export interface ZombieState {
  id: number;
  variant: ZombieVariant;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  hp: number;
  maxHp: number;
  aiState: ZombieAiState;
  stateTimer: number;
  hitFlashTimer: number;
  punchDidHit: boolean;
  walkPhase: number;
  hopCooldown: number;
  slamCooldown: number;
  hatPopped: boolean;
  eyeSeed: number;
}

export interface ProjectileState {
  id: number;
  weapon: 'pistol' | 'rifle' | 'confetti' | 'boomerang' | 'pet';
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  knockback: number;
  stun: number;
  pierceLeft: number;
  distanceLeft: number;
  returning: boolean;
  rotation: number;
  color: string;
  hitIds: number[];
}

export interface PetState {
  x: number;
  y: number;
  facing: 1 | -1;
  bobPhase: number;
  attackCooldown: number;
  mode: 'follow' | 'fetch';
}

export interface StickerTracker {
  weaponsUsed: WeaponId[];
  powersUsed: string[];
  bubblesPopped: number;
  dodges: number;
  tookDamageThisRound: boolean;
}

export interface StarRainDropState {
  id: number;
  x: number;
  y: number;
  vy: number;
  delay: number;
  size: number;
  color: string;
}

export interface FlyingHatState {
  id: number;
  variant: ZombieVariant;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  vRot: number;
  color: string;
  age: number;
  lifespan: number;
}

export interface HealthBubbleState {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  baseY: number;
  vy: number;
  falling: boolean;
  age: number;
  lifespan: number;
  bobPhase: number;
}

export interface ParticleState {
  id: number;
  kind: 'confetti' | 'star' | 'poof' | 'sparkle' | 'bubble_ring';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  age: number;
  lifespan: number;
}

export interface CalloutState {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  style: 'speech' | 'pop' | 'score';
  age: number;
  lifespan: number;
}

export type GameEventType =
  | 'swing'
  | 'shoot'
  | 'reload'
  | 'hit'
  | 'zombie_defeat'
  | 'punch_windup'
  | 'punch_hit'
  | 'boss_slam'
  | 'shield_block'
  | 'bubble_drop'
  | 'bubble_pop'
  | 'sparkle_blast'
  | 'bubble_shield'
  | 'star_rain'
  | 'dash'
  | 'page_flip'
  | 'round_clear'
  | 'player_ko'
  | 'weapon_swap'
  | 'pet_shoot'
  | 'sticker_unlock';

export interface GameEvent {
  type: GameEventType;
  weapon?: WeaponId;
  sticker?: StickerId;
  x?: number;
  y?: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
  aimX: number | null;
  sparkleBlast: boolean;
  bubbleShield: boolean;
  starRain: boolean;
  dash: boolean;
  selectWeapon: WeaponId | null;
  cycleWeapon: 1 | -1 | 0;
  advance: boolean;
}

export function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    jump: false,
    attack: false,
    aimX: null,
    sparkleBlast: false,
    bubbleShield: false,
    starRain: false,
    dash: false,
    selectWeapon: null,
    cycleWeapon: 0,
    advance: false,
  };
}

export interface GameState {
  mode: GameMode;
  time: number;
  round: number;
  weaponTier: number;
  lastUnlockedWeapon: WeaponId | null;
  points: number;
  roundStartPoints: number;
  bestPoints: number;
  bestRound: number;
  spawnQueue: ZombieVariant[];
  spawnTimer: number;
  skyDropTimer: number;
  roundClearTimer: number;
  pageFlipTimer: number;
  hitstopTimer: number;
  screenShake: number;
  nextId: number;
  player: PlayerState;
  pet: PetState;
  zombies: ZombieState[];
  projectiles: ProjectileState[];
  starDrops: StarRainDropState[];
  flyingHats: FlyingHatState[];
  bubbles: HealthBubbleState[];
  particles: ParticleState[];
  callouts: CalloutState[];
  events: GameEvent[];
  unlockedStickers: StickerId[];
  stickerTracker: StickerTracker;
  stickerToast: { id: StickerId; timer: number } | null;
}
