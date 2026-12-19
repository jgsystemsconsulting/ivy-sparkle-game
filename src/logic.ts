import {
  ARENA,
  BUBBLE_CFG,
  PLAYER_CFG,
  POWERS,
  ROUND_CFG,
  WEAPON_ORDER,
  WEAPONS,
  ZOMBIE_COMBAT,
  ZOMBIE_VARIANTS,
  type GameEvent,
  type GameState,
  type InputState,
  type PetState,
  type PickupKind,
  type PlayerState,
  type StickerId,
  type StickerTracker,
  type WeaponAmmoState,
  type WeaponId,
  type ZombieState,
  type ZombieVariant,
} from './types.ts';

export type RngFn = () => number;

const CONFETTI_COLORS = ['#ff8cc6', '#ffd166', '#72efdd', '#9d7fe8', '#74c0fc', '#a8e6cf'];
const POOF_COLORS = ['#fff7fc', '#eef5ff', '#f7ecff'];
const POWERUP_KINDS: readonly PickupKind[] = ['magnet', 'turbo', 'mega', 'pet_super', 'pet_heal'];

export function totalZombiesForRound(round: number): number {
  const safeRound = Math.max(1, Math.floor(round));
  if (safeRound === 1) return 4;
  if (safeRound === 2) return 8;
  return 8 + (safeRound - 2) * 5;
}

export function punchDamageForRound(round: number): number {
  if (round >= 11) return 40;
  if (round >= 6) return 30;
  return ZOMBIE_COMBAT.punchDamage;
}

export function buildSpawnQueue(round: number, rng: RngFn = Math.random): ZombieVariant[] {
  const total = totalZombiesForRound(round);
  const queue: ZombieVariant[] = [];

  if (round <= 1) {
    for (let i = 0; i < total; i++) queue.push('walker');
    return queue;
  }

  for (let i = 0; i < total; i++) {
    if (round >= 3 && round % 3 === 0 && i === total - 1) {
      queue.push('boss');
      continue;
    }
    if (round >= 3 && i === total - 1) {
      queue.push('chunky');
      continue;
    }
    const r = rng();
    if (round >= 3 && r < 0.2) {
      queue.push('chunky');
    } else if (r < 0.52) {
      queue.push('hopper');
    } else {
      queue.push('walker');
    }
  }
  return queue;
}

function createAmmoMap(): Record<WeaponId, WeaponAmmoState> {
  return {
    axe: { ammo: 0, reloadTimer: 0 },
    knife: { ammo: 0, reloadTimer: 0 },
    hammer: { ammo: 0, reloadTimer: 0 },
    pistol: { ammo: WEAPONS.pistol.clipSize, reloadTimer: 0 },
    rifle: { ammo: WEAPONS.rifle.clipSize, reloadTimer: 0 },
    confetti: { ammo: WEAPONS.confetti.clipSize, reloadTimer: 0 },
    boomerang: { ammo: 0, reloadTimer: 0 },
  };
}

function createPlayer(): PlayerState {
  return {
    x: ARENA.width * 0.5,
    y: ARENA.groundY,
    vx: 0,
    vy: 0,
    facing: -1,
    onGround: true,
    hp: PLAYER_CFG.maxHp,
    maxHp: PLAYER_CFG.maxHp,
    invulnTimer: 0,
    activeWeapon: 'axe',
    attackCooldown: 0,
    swingTimer: 0,
    swingWeapon: 'axe',
    swingHitIds: [],
    pocketFlashTimer: 0,
    pocketFlashWeapon: 'axe',
    sparkleBlastCooldown: 0,
    sparkleBlastFlash: 0,
    sparkleCharge: 0,
    bubbleShieldCooldown: 0,
    bubbleShieldTimer: 0,
    starRainCooldown: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashDir: -1,
    magnetTimer: 0,
    turboTimer: 0,
    megaHammerTimer: 0,
    superPetTimer: 0,
    walkPhase: 0,
    ammo: createAmmoMap(),
  };
}

function createPet(): PetState {
  return {
    x: ARENA.width * 0.5 + 56,
    y: ARENA.groundY - 72,
    facing: -1,
    bobPhase: 0,
    attackCooldown: 1.0,
    mode: 'follow',
  };
}

function createStickerTracker(): StickerTracker {
  return {
    weaponsUsed: ['axe'],
    powersUsed: [],
    bubblesPopped: 0,
    dodges: 0,
    tookDamageThisRound: false,
  };
}

export function isWeaponUnlocked(round: number, weapon: WeaponId): boolean {
  return round >= WEAPONS[weapon].unlockRound;
}

export function weaponUnlockedOnRound(round: number): WeaponId | null {
  for (const id of WEAPON_ORDER) {
    if (WEAPONS[id].unlockRound === round && round > 1) return id;
  }
  return null;
}

export function createInitialState(
  bestPoints = 0,
  bestRound = 1,
  unlockedStickers: readonly StickerId[] = [],
): GameState {
  return {
    mode: 'title',
    time: 0,
    round: 1,
    weaponTier: 1,
    lastUnlockedWeapon: null,
    points: 0,
    roundStartPoints: 0,
    bestPoints: sanitizeStat(bestPoints, 0),
    bestRound: sanitizeStat(bestRound, 1),
    spawnQueue: [],
    spawnTimer: 0,
    skyDropTimer: BUBBLE_CFG.skyDropMinInterval,
    roundClearTimer: 0,
    pageFlipTimer: 0,
    hitstopTimer: 0,
    screenShake: 0,
    nextId: 1,
    player: createPlayer(),
    pet: createPet(),
    zombies: [],
    projectiles: [],
    starDrops: [],
    flyingHats: [],
    bubbles: [],
    particles: [],
    callouts: [],
    events: [],
    unlockedStickers: [...unlockedStickers],
    stickerTracker: createStickerTracker(),
    stickerToast: null,
  };
}

function sanitizeStat(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(fallback, Math.floor(value));
}

function nextEntityId(state: GameState): number {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

function pushEvent(state: GameState, event: GameEvent): void {
  state.events.push(event);
}

function unlockSticker(state: GameState, id: StickerId): void {
  if (state.unlockedStickers.includes(id)) return;
  state.unlockedStickers.push(id);
  state.stickerToast = { id, timer: 3.1 };
  pushEvent(state, { type: 'sticker_unlock', sticker: id });
}

function recordWeaponUsed(state: GameState, weapon: WeaponId): void {
  if (!state.stickerTracker.weaponsUsed.includes(weapon)) {
    state.stickerTracker.weaponsUsed.push(weapon);
  }
  if (state.stickerTracker.weaponsUsed.length >= WEAPON_ORDER.length) {
    unlockSticker(state, 'pocket_pro');
  }
}

function recordPowerUsed(state: GameState, power: string): void {
  if (!state.stickerTracker.powersUsed.includes(power)) {
    state.stickerTracker.powersUsed.push(power);
  }
  if (state.stickerTracker.powersUsed.length >= 4) {
    unlockSticker(state, 'star_caller');
  }
}

function setupRound(state: GameState, round: number, rng: RngFn, resetPlayerHp: boolean): void {
  state.round = Math.max(1, Math.floor(round));
  state.bestRound = Math.max(state.bestRound, state.round);
  if (state.round >= 5) unlockSticker(state, 'round_five');
  state.stickerTracker.tookDamageThisRound = false;
  state.lastUnlockedWeapon = weaponUnlockedOnRound(state.round);
  if (!isWeaponUnlocked(state.round, state.player.activeWeapon)) {
    state.player.activeWeapon = 'axe';
  }
  // Auto-equip newly unlocked weapon on entering that round so Ivy tries it right away!
  if (state.lastUnlockedWeapon) {
    state.player.activeWeapon = state.lastUnlockedWeapon;
    state.player.pocketFlashTimer = 0.7;
    state.player.pocketFlashWeapon = state.lastUnlockedWeapon;
    spawnCallout(
      state,
      `NEW: ${WEAPONS[state.lastUnlockedWeapon].label.toUpperCase()}!`,
      ARENA.width * 0.5,
      ARENA.groundY - 134,
      '#e64980',
      'speech',
      1.6,
    );
  }
  state.spawnQueue = buildSpawnQueue(state.round, rng);
  state.spawnTimer = 0.25;
  state.skyDropTimer = BUBBLE_CFG.skyDropMinInterval + rng() * 3.0;
  state.roundClearTimer = 0;
  state.hitstopTimer = 0;
  state.zombies = [];
  state.projectiles = [];
  state.starDrops = [];
  state.flyingHats = [];
  state.bubbles = [];
  state.player.x = ARENA.width * 0.5;
  state.player.y = ARENA.groundY;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.onGround = true;
  state.player.invulnTimer = 0.5;
  state.player.swingTimer = 0;
  state.player.swingHitIds = [];
  state.player.dashTimer = 0;
  state.pet.x = state.player.x - state.player.facing * 56;
  state.pet.y = ARENA.groundY - 72;
  state.pet.mode = 'follow';
  if (resetPlayerHp) {
    state.player.hp = PLAYER_CFG.maxHp;
    state.player.ammo = createAmmoMap();
    state.player.sparkleBlastCooldown = 0;
    state.player.sparkleCharge = 0;
    state.player.bubbleShieldCooldown = 0;
    state.player.bubbleShieldTimer = 0;
    state.player.starRainCooldown = 0;
    state.player.dashCooldown = 0;
    state.player.magnetTimer = 0;
    state.player.turboTimer = 0;
    state.player.megaHammerTimer = 0;
    state.player.superPetTimer = 0;
  }
  state.mode = 'playing';
}

export function startGame(state: GameState, rng: RngFn = Math.random): void {
  state.points = 0;
  state.roundStartPoints = 0;
  state.weaponTier = 1;
  state.lastUnlockedWeapon = null;
  state.particles = [];
  state.callouts = [];
  state.events = [];
  state.pageFlipTimer = 0;
  state.screenShake = 0;
  setupRound(state, 1, rng, true);
}

export function retryCurrentRound(state: GameState, rng: RngFn = Math.random): void {
  state.points = state.roundStartPoints;
  state.particles = [];
  state.callouts = [];
  state.events = [];
  state.pageFlipTimer = 0;
  state.screenShake = 0;
  setupRound(state, state.round, rng, true);
}

export function restartFromRoundOne(state: GameState, rng: RngFn = Math.random): void {
  startGame(state, rng);
}

export function togglePause(state: GameState): void {
  if (state.mode === 'playing') {
    state.mode = 'paused';
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
  }
}

export function selectWeapon(state: GameState, weapon: WeaponId): void {
  if (!isWeaponUnlocked(state.round, weapon)) return;
  if (state.player.activeWeapon === weapon) return;
  state.player.activeWeapon = weapon;
  state.player.pocketFlashTimer = 0.45;
  state.player.pocketFlashWeapon = weapon;
  if (state.player.swingTimer > 0 && state.player.swingWeapon !== weapon) {
    state.player.swingTimer = 0;
    state.player.swingHitIds = [];
  }
  pushEvent(state, { type: 'weapon_swap', weapon });
}

function cycleActiveWeapon(state: GameState, delta: 1 | -1): void {
  const unlocked = WEAPON_ORDER.filter((id) => isWeaponUnlocked(state.round, id));
  if (unlocked.length <= 1) return;
  const idx = Math.max(0, unlocked.indexOf(state.player.activeWeapon));
  const nextIdx = (idx + delta + unlocked.length) % unlocked.length;
  selectWeapon(state, unlocked[nextIdx]);
}

function spawnCallout(
  state: GameState,
  text: string,
  x: number,
  y: number,
  color: string,
  style: 'speech' | 'pop' | 'score',
  lifespan = 0.9,
): void {
  if (state.callouts.length >= 26) state.callouts.shift();
  let finalY = y;
  for (const existing of state.callouts) {
    if (Math.abs(existing.x - x) < 48 && Math.abs(existing.y - finalY) < 24) {
      finalY = existing.y - 26;
    }
  }
  state.callouts.push({
    id: nextEntityId(state),
    text,
    x,
    y: finalY,
    vy: style === 'speech' ? -28 : -54,
    color,
    style,
    age: 0,
    lifespan,
  });
}

function spawnParticle(
  state: GameState,
  kind: 'confetti' | 'star' | 'poof' | 'sparkle' | 'bubble_ring',
  x: number,
  y: number,
  vx: number,
  vy: number,
  size: number,
  color: string,
  lifespan: number,
  vRot = 0,
): void {
  if (state.particles.length >= 280) state.particles.shift();
  state.particles.push({
    id: nextEntityId(state),
    kind,
    x,
    y,
    vx,
    vy,
    size,
    color,
    rotation: 0,
    vRot,
    age: 0,
    lifespan,
  });
}

function spawnPoofBurst(state: GameState, x: number, y: number, rng: RngFn, count = 12): void {
  for (let i = 0; i < 4; i++) {
    const angle = (Math.PI * 2 * i) / 4 + rng() * 0.5;
    spawnParticle(
      state,
      'poof',
      x + Math.cos(angle) * 14,
      y + Math.sin(angle) * 10,
      Math.cos(angle) * (40 + rng() * 35),
      Math.sin(angle) * 35 - 20,
      20 + rng() * 14,
      POOF_COLORS[i % POOF_COLORS.length],
      0.55 + rng() * 0.2,
    );
  }
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = 110 + rng() * 210;
    const isStar = i % 3 === 0;
    spawnParticle(
      state,
      isStar ? 'star' : 'confetti',
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 130,
      isStar ? 10 + rng() * 6 : 8 + rng() * 5,
      CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)],
      0.7 + rng() * 0.5,
      (rng() - 0.5) * 12,
    );
  }
}

function spawnSparkleHit(state: GameState, x: number, y: number, color: string, rng: RngFn): void {
  for (let i = 0; i < 5; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = 80 + rng() * 130;
    spawnParticle(
      state,
      i % 2 === 0 ? 'sparkle' : 'star',
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 50,
      7 + rng() * 5,
      i === 0 ? color : CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      0.35 + rng() * 0.2,
      (rng() - 0.5) * 8,
    );
  }
}

function popZombieHat(state: GameState, z: ZombieState, dir: 1 | -1, rng: RngFn): void {
  const spec = ZOMBIE_VARIANTS[z.variant];
  if (z.hatPopped || !spec.hatColor) return;
  z.hatPopped = true;
  if (state.flyingHats.length >= 16) state.flyingHats.shift();
  state.flyingHats.push({
    id: nextEntityId(state),
    variant: z.variant,
    x: z.x,
    y: z.y - spec.height - 6,
    vx: dir * (130 + rng() * 90),
    vy: -360 - rng() * 120,
    rotation: 0,
    vRot: dir * (7 + rng() * 5),
    color: spec.hatColor,
    age: 0,
    lifespan: 1.5,
  });
}

function spawnPickup(
  state: GameState,
  kind: PickupKind,
  x: number,
  rng: RngFn,
  fromSky = false,
): void {
  if (state.bubbles.length >= BUBBLE_CFG.maxActive) return;
  const clampedX = Math.max(ARENA.minX + 36, Math.min(ARENA.maxX - 36, x));
  const landY = ARENA.groundY - 48;
  const startY = fromSky ? -28 : landY;
  state.bubbles.push({
    id: nextEntityId(state),
    kind,
    x: clampedX,
    y: startY,
    baseY: landY,
    vy: fromSky ? 115 : 0,
    falling: fromSky,
    age: 0,
    lifespan: BUBBLE_CFG.lifespan,
    bobPhase: rng() * Math.PI * 2,
  });
  pushEvent(state, { type: 'bubble_drop', x: clampedX, y: startY });
}

function addSparkleCharge(state: GameState, amount: number): void {
  const p = state.player;
  if (p.sparkleBlastCooldown <= 0) {
    p.sparkleCharge = 0;
    return;
  }
  p.sparkleCharge = Math.min(100, p.sparkleCharge + amount);
  if (p.sparkleCharge >= 100) {
    p.sparkleCharge = 0;
    p.sparkleBlastCooldown = 0;
    spawnCallout(state, 'SPARKLE READY!', p.x, p.y - 166, '#e64980', 'pop', 0.95);
  }
}

export function spawnZombie(state: GameState, variant: ZombieVariant, side: -1 | 1, rng: RngFn = Math.random): ZombieState {
  const spec = ZOMBIE_VARIANTS[variant];
  // Strong steady HP ramp as rounds advance (+15% per round, capped at 4x total HP)
  const hpMult = 1 + Math.min(ZOMBIE_COMBAT.maxHpBonus, Math.max(0, state.round - 1) * ZOMBIE_COMBAT.hpPerRound);
  const scaledHp = Math.round(spec.hp * hpMult);
  const zombie: ZombieState = {
    id: nextEntityId(state),
    variant,
    x: side < 0 ? -36 : ARENA.width + 36,
    y: ARENA.groundY,
    vx: 0,
    vy: 0,
    facing: side < 0 ? 1 : -1,
    onGround: true,
    hp: scaledHp,
    maxHp: scaledHp,
    aiState: 'walk',
    stateTimer: 0,
    hitFlashTimer: 0,
    punchDidHit: false,
    walkPhase: rng() * Math.PI * 2,
    hopCooldown: 0.7 + rng() * 0.9,
    slamCooldown: 3.4,
    hatPopped: false,
    eyeSeed: rng(),
  };
  state.zombies.push(zombie);
  return zombie;
}

function defeatZombie(state: GameState, index: number, knockDir: 1 | -1, rng: RngFn): void {
  const z = state.zombies[index];
  const spec = ZOMBIE_VARIANTS[z.variant];
  const centerY = z.y - spec.height * 0.55;

  popZombieHat(state, z, knockDir, rng);
  state.zombies.splice(index, 1);
  state.points += 1;
  state.bestPoints = Math.max(state.bestPoints, state.points);
  unlockSticker(state, 'first_poof');
  if (z.variant === 'boss') unlockSticker(state, 'boss_buster');
  addSparkleCharge(state, POWERS.sparkleBlast.chargePerDefeat);

  spawnPoofBurst(state, z.x, centerY, rng, z.variant === 'boss' ? 28 : 12);
  spawnCallout(
    state,
    z.variant === 'boss' ? 'MEGA POOF!' : 'POOF!',
    z.x,
    centerY - 22,
    z.variant === 'boss' ? '#e64980' : '#9d7fe8',
    'pop',
    z.variant === 'boss' ? 1.0 : 0.65,
  );
  spawnCallout(state, '+1', z.x + 18, centerY - 46, '#2b8a3e', 'score', 0.85);
  pushEvent(state, { type: 'zombie_defeat', x: z.x, y: centerY });

  if (z.variant === 'boss') {
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.06);
    state.screenShake = Math.max(state.screenShake, 11);
    if (state.weaponTier < 6) {
      state.weaponTier += 1;
      spawnCallout(state, `TIER ★${state.weaponTier}!`, state.player.x, state.player.y - 142, '#f08c00', 'speech', 1.3);
    }
    spawnPickup(state, 'health', z.x - 30, rng);
    const kind = POWERUP_KINDS[Math.floor(rng() * POWERUP_KINDS.length)];
    spawnPickup(state, kind, z.x + 30, rng);
    return;
  }

  const healthChance = spec.guaranteedBubble
    ? 1
    : state.player.hp <= BUBBLE_CFG.lowHpThreshold
      ? BUBBLE_CFG.lowHpDropChance
      : BUBBLE_CFG.baseDropChance;
  // Special items drop more frequently in tougher later rounds!
  const powerupChance = Math.min(0.32, BUBBLE_CFG.powerupDropChance + Math.max(0, state.round - 1) * 0.03);
  if (rng() < healthChance) {
    spawnPickup(state, 'health', z.x, rng);
  } else if (rng() < powerupChance) {
    const kind = POWERUP_KINDS[Math.floor(rng() * POWERUP_KINDS.length)];
    spawnPickup(state, kind, z.x, rng);
  }
}

function applyDamageToZombie(
  state: GameState,
  z: ZombieState,
  damage: number,
  knockDir: 1 | -1,
  knockSpeed: number,
  stunDuration: number,
  rng: RngFn,
  calloutText?: string,
  triggerHitstop = false,
): boolean {
  const spec = ZOMBIE_VARIANTS[z.variant];
  z.hp -= damage;
  z.hitFlashTimer = 0.14;
  z.vx = knockDir * (z.variant === 'boss' ? knockSpeed * 0.45 : knockSpeed);
  addSparkleCharge(state, POWERS.sparkleBlast.chargePerHit);

  if (stunDuration >= 0.25 && z.variant !== 'boss') {
    z.aiState = 'stunned';
    z.stateTimer = Math.max(z.stateTimer, stunDuration);
    z.punchDidHit = false;
  } else if (stunDuration >= 0.55 && z.variant === 'boss') {
    z.aiState = 'stunned';
    z.stateTimer = Math.max(z.stateTimer, 0.35);
    z.punchDidHit = false;
  }

  if (stunDuration >= 0.4 || z.hp <= damage) {
    popZombieHat(state, z, knockDir, rng);
  }

  if (triggerHitstop || z.variant === 'boss') {
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.042);
  }

  const centerY = z.y - spec.height * 0.55;
  spawnSparkleHit(state, z.x, centerY, '#ffd166', rng);
  if (calloutText) {
    spawnCallout(state, calloutText, z.x, centerY - 36, '#f08c00', 'pop', 0.55);
  }
  pushEvent(state, { type: 'hit', x: z.x, y: centerY });

  if (z.hp <= 0) {
    const idx = state.zombies.indexOf(z);
    if (idx !== -1) defeatZombie(state, idx, knockDir, rng);
    return true;
  }
  return false;
}

function updateWeaponReloads(state: GameState, dt: number): void {
  for (const id of WEAPON_ORDER) {
    const spec = WEAPONS[id];
    if (spec.kind !== 'ranged') continue;
    const ammoState = state.player.ammo[id];
    if (ammoState.reloadTimer > 0) {
      ammoState.reloadTimer = Math.max(0, ammoState.reloadTimer - dt);
      if (ammoState.reloadTimer === 0) {
        ammoState.ammo = spec.clipSize;
      }
    }
  }
}

function triggerAttack(state: GameState, rng: RngFn): void {
  const p = state.player;
  const spec = WEAPONS[p.activeWeapon];
  if (p.attackCooldown > 0) return;
  recordWeaponUsed(state, p.activeWeapon);

  const tierMult = 1 + (state.weaponTier - 1) * 0.15;
  const megaMult = p.megaHammerTimer > 0 ? 1.8 : 1;
  const cdMult = p.turboTimer > 0 ? 0.78 : 1;

  if (spec.kind === 'melee') {
    p.attackCooldown = spec.cooldown * cdMult;
    p.swingTimer = spec.swingDuration;
    p.swingWeapon = spec.id;
    p.swingHitIds = [];
    pushEvent(state, { type: 'swing', weapon: spec.id, x: p.x, y: p.y - 54 });
    evaluateMeleeHits(state, rng);
    return;
  }

  if (spec.kind === 'boomerang') {
    const alreadyOut = state.projectiles.some((pr) => pr.weapon === 'boomerang');
    if (alreadyOut) return;
    p.attackCooldown = spec.cooldown * cdMult;
    p.swingTimer = spec.swingDuration;
    p.swingWeapon = 'boomerang';
    state.projectiles.push({
      id: nextEntityId(state),
      weapon: 'boomerang',
      x: p.x + p.facing * 36,
      y: p.y - 56,
      vx: p.facing * spec.projectileSpeed,
      vy: 0,
      damage: Math.round(spec.damage * tierMult * megaMult),
      knockback: spec.knockback * (p.megaHammerTimer > 0 ? 1.3 : 1),
      stun: spec.stun,
      pierceLeft: spec.pierce,
      distanceLeft: spec.range,
      returning: false,
      rotation: 0,
      color: spec.accentColor,
      hitIds: [],
    });
    pushEvent(state, { type: 'swing', weapon: 'boomerang', x: p.x, y: p.y - 56 });
    return;
  }

  const ammoState = p.ammo[spec.id];
  if (ammoState.reloadTimer > 0) return;
  if (ammoState.ammo <= 0) {
    ammoState.reloadTimer = spec.reloadDuration;
    pushEvent(state, { type: 'reload', weapon: spec.id });
    return;
  }

  ammoState.ammo -= 1;
  p.attackCooldown = spec.cooldown * cdMult;
  p.swingTimer = spec.swingDuration;
  p.swingWeapon = spec.id;
  const spawnX = p.x + p.facing * 38;
  const spawnY = p.y - 56;

  if (spec.id === 'confetti') {
    for (let i = 0; i < spec.pellets; i++) {
      const spread = (i - (spec.pellets - 1) * 0.5) * 65;
      state.projectiles.push({
        id: nextEntityId(state),
        weapon: 'confetti',
        x: spawnX,
        y: spawnY,
        vx: p.facing * (spec.projectileSpeed + (i % 2 === 0 ? 45 : -25)),
        vy: spread,
        damage: Math.round(spec.damage * tierMult * megaMult),
        knockback: spec.knockback,
        stun: spec.stun,
        pierceLeft: 1,
        distanceLeft: spec.range,
        returning: false,
        rotation: i * 0.7,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        hitIds: [],
      });
    }
  } else {
    state.projectiles.push({
      id: nextEntityId(state),
      weapon: spec.id as 'pistol' | 'rifle',
      x: spawnX,
      y: spawnY,
      vx: p.facing * spec.projectileSpeed,
      vy: 0,
      damage: Math.round(spec.damage * tierMult * megaMult),
      knockback: spec.knockback,
      stun: spec.stun,
      pierceLeft: spec.pierce,
      distanceLeft: spec.range,
      returning: false,
      rotation: 0,
      color: spec.accentColor,
      hitIds: [],
    });
  }

  spawnSparkleHit(state, spawnX, spawnY, spec.accentColor, rng);
  pushEvent(state, { type: 'shoot', weapon: spec.id, x: spawnX, y: spawnY });

  if (ammoState.ammo <= 0) {
    ammoState.reloadTimer = spec.reloadDuration;
    pushEvent(state, { type: 'reload', weapon: spec.id });
  }
}

function evaluateMeleeHits(state: GameState, rng: RngFn): void {
  const p = state.player;
  const spec = WEAPONS[p.swingWeapon];
  if (spec.kind !== 'melee' || p.swingTimer <= 0) return;

  const tierMult = 1 + (state.weaponTier - 1) * 0.15;
  const isMega = p.megaHammerTimer > 0;
  const isMegaHammer = spec.id === 'hammer' && isMega;
  const range = isMega ? spec.range + 34 : spec.range;
  const damage = Math.round(spec.damage * tierMult * (isMega ? 1.8 : 1));
  const knockback = isMegaHammer ? 520 : isMega ? spec.knockback * 1.4 : spec.knockback;

  const targets = [...state.zombies];
  let hitCount = 0;

  for (const z of targets) {
    if (p.swingHitIds.includes(z.id)) continue;
    const dx = z.x - p.x;
    const signedDx = dx * p.facing;
    const dy = Math.abs(z.y - p.y);
    if (signedDx >= -28 && signedDx <= range && dy <= (isMegaHammer ? 112 : 92)) {
      p.swingHitIds.push(z.id);
      hitCount += 1;
      const knockDir: 1 | -1 = dx >= 0 ? 1 : -1;
      const callout = isMegaHammer ? 'MEGA BONK!' : spec.id === 'hammer' ? 'BONK!' : undefined;
      const defeated = applyDamageToZombie(
        state,
        z,
        damage,
        knockDir,
        knockback,
        isMegaHammer ? 0.9 : spec.stun,
        rng,
        callout,
        spec.id === 'hammer',
      );
      if (spec.id === 'hammer') {
        state.screenShake = Math.max(state.screenShake, isMegaHammer ? 10 : 6);
      }
      if (spec.id === 'axe' && (defeated || hitCount >= 2)) {
        spawnCallout(state, 'haaa yaa!', p.x + p.facing * 24, p.y - 114, '#7048e8', 'speech', 0.85);
      }
    }
  }

  if (spec.id === 'hammer' && hitCount > 0) {
    spawnCallout(state, 'haaa yaa!', p.x + p.facing * 20, p.y - 116, '#f08c00', 'speech', 0.85);
  }
}

export function triggerSparkleBlast(state: GameState, rng: RngFn = Math.random): boolean {
  const p = state.player;
  if (p.sparkleBlastCooldown > 0) return false;

  p.sparkleBlastCooldown = POWERS.sparkleBlast.cooldown;
  recordPowerUsed(state, 'sparkleBlast');
  p.sparkleCharge = 0;
  p.sparkleBlastFlash = 0.55;
  state.screenShake = Math.max(state.screenShake, 9);

  spawnCallout(state, 'haaa yaa!', p.x, p.y - 122, '#e64980', 'speech', 1.0);
  spawnParticle(state, 'bubble_ring', p.x, p.y - 48, 0, 0, POWERS.sparkleBlast.radius, '#ff8cc6', 0.45);
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * 2 * i) / 20;
    spawnParticle(
      state,
      i % 2 === 0 ? 'star' : 'sparkle',
      p.x + Math.cos(angle) * 24,
      p.y - 48 + Math.sin(angle) * 18,
      Math.cos(angle) * 320,
      Math.sin(angle) * 220 - 40,
      10 + (i % 3) * 3,
      CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      0.65,
      6,
    );
  }

  const targets = [...state.zombies];
  for (const z of targets) {
    const dx = z.x - p.x;
    const dy = (z.y - 48) - (p.y - 48);
    const dist = Math.hypot(dx, dy);
    if (dist <= POWERS.sparkleBlast.radius) {
      const knockDir: 1 | -1 = dx >= 0 ? 1 : -1;
      applyDamageToZombie(
        state,
        z,
        POWERS.sparkleBlast.damage,
        knockDir,
        POWERS.sparkleBlast.knockback,
        POWERS.sparkleBlast.stun,
        rng,
      );
    }
  }

  pushEvent(state, { type: 'sparkle_blast', x: p.x, y: p.y - 48 });
  return true;
}

export function triggerBubbleShield(state: GameState): boolean {
  const p = state.player;
  if (p.bubbleShieldCooldown > 0) return false;

  p.bubbleShieldCooldown = POWERS.bubbleShield.cooldown;
  recordPowerUsed(state, 'bubbleShield');
  p.bubbleShieldTimer = POWERS.bubbleShield.duration;
  spawnCallout(state, 'Bubble!', p.x, p.y - 116, '#1098ad', 'pop', 0.75);
  pushEvent(state, { type: 'bubble_shield', x: p.x, y: p.y - 48 });
  return true;
}

export function triggerStarRain(state: GameState, rng: RngFn = Math.random): boolean {
  const p = state.player;
  if (p.starRainCooldown > 0) return false;

  p.starRainCooldown = POWERS.starRain.cooldown;
  recordPowerUsed(state, 'starRain');
  spawnCallout(state, 'STAR RAIN!', p.x, p.y - 124, '#f08c00', 'speech', 0.95);
  for (let i = 0; i < POWERS.starRain.dropCount; i++) {
    const frac = i / Math.max(1, POWERS.starRain.dropCount - 1);
    const x = 140 + frac * 1000 + (rng() - 0.5) * 65;
    state.starDrops.push({
      id: nextEntityId(state),
      x: Math.max(ARENA.minX + 30, Math.min(ARENA.maxX - 30, x)),
      y: -40,
      vy: 640 + rng() * 140,
      delay: i * (POWERS.starRain.spawnWindow / POWERS.starRain.dropCount),
      size: 20 + (i % 3) * 5,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    });
  }
  pushEvent(state, { type: 'star_rain', x: p.x, y: 100 });
  return true;
}

export function triggerDash(state: GameState, moveDir: -1 | 0 | 1): boolean {
  const p = state.player;
  if (p.dashCooldown > 0) return false;

  const dir: 1 | -1 = moveDir !== 0 ? (moveDir > 0 ? 1 : -1) : p.facing;
  p.dashCooldown = POWERS.dash.cooldown;
  recordPowerUsed(state, 'dash');
  if (state.zombies.some((z) => Math.abs(z.x - p.x) < 150)) {
    state.stickerTracker.dodges += 1;
    if (state.stickerTracker.dodges >= 3) unlockSticker(state, 'dodger');
  }
  p.dashTimer = PLAYER_CFG.dashDuration;
  p.dashDir = dir;
  p.facing = dir;
  p.vx = dir * PLAYER_CFG.dashSpeed;
  p.vy = -210;
  p.onGround = false;
  p.invulnTimer = Math.max(p.invulnTimer, PLAYER_CFG.dashInvuln);
  spawnCallout(state, 'ZOOM!', p.x, p.y - 108, '#8d5cf6', 'pop', 0.55);
  pushEvent(state, { type: 'dash', x: p.x, y: p.y - 40 });
  return true;
}

function updateStarDrops(state: GameState, dt: number, rng: RngFn): void {
  for (let i = state.starDrops.length - 1; i >= 0; i--) {
    const d = state.starDrops[i];
    if (d.delay > 0) {
      d.delay -= dt;
      continue;
    }
    d.y += d.vy * dt;
    if (rng() < 0.45) {
      spawnParticle(state, 'sparkle', d.x, d.y - 8, (rng() - 0.5) * 30, -30, 6, d.color, 0.25);
    }

    if (d.y >= ARENA.groundY - 12) {
      spawnPoofBurst(state, d.x, ARENA.groundY - 22, rng, 6);
      state.screenShake = Math.max(state.screenShake, 3);
      const targets = [...state.zombies];
      for (const z of targets) {
        if (Math.abs(z.x - d.x) <= 78) {
          const knockDir: 1 | -1 = z.x >= d.x ? 1 : -1;
          applyDamageToZombie(
            state,
            z,
            POWERS.starRain.damage,
            knockDir,
            POWERS.starRain.knockback,
            POWERS.starRain.stun,
            rng,
          );
        }
      }
      state.starDrops.splice(i, 1);
    }
  }
}

function updateProjectiles(state: GameState, dt: number, rng: RngFn): void {
  const p = state.player;
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.rotation += dt * (proj.weapon === 'boomerang' ? 18 : proj.weapon === 'confetti' ? 10 : 0);

    if (proj.weapon === 'boomerang') {
      if (proj.returning) {
        const dx = p.x - proj.x;
        const dy = (p.y - 54) - proj.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 38) {
          state.projectiles.splice(i, 1);
          continue;
        }
        const spd = WEAPONS.boomerang.projectileSpeed * 1.12;
        proj.vx = (dx / dist) * spd;
        proj.vy = (dy / dist) * spd;
      } else {
        proj.distanceLeft -= Math.abs(proj.vx * dt);
        if (proj.distanceLeft <= 0 || proj.x <= ARENA.minX - 20 || proj.x >= ARENA.maxX + 20) {
          proj.returning = true;
          proj.hitIds = [];
        }
      }
      if (rng() < 0.65) {
        spawnParticle(state, 'sparkle', proj.x, proj.y, 0, 0, 6, CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)], 0.22);
      }
    } else if (proj.weapon === 'rifle' && rng() < 0.5) {
      spawnParticle(state, 'sparkle', proj.x, proj.y, 0, 0, 5, '#72efdd', 0.18);
    }

    const moveX = proj.vx * dt;
    proj.x += moveX;
    proj.y += proj.vy * dt;
    if (proj.weapon !== 'boomerang') {
      proj.distanceLeft -= Math.abs(moveX);
    }

    let remove =
      proj.weapon !== 'boomerang' &&
      (proj.distanceLeft <= 0 || proj.x < -80 || proj.x > ARENA.width + 80 || proj.y > ARENA.groundY + 20);

    if (!remove) {
      const candidates = state.zombies.filter((z) => {
        if (proj.hitIds.includes(z.id)) return false;
        const spec = ZOMBIE_VARIANTS[z.variant];
        const halfW = spec.width * 0.5 + (proj.weapon === 'boomerang' ? 20 : 14);
        const topY = z.y - spec.height - 10;
        const bottomY = z.y + 4;
        return proj.x >= z.x - halfW && proj.x <= z.x + halfW && proj.y >= topY && proj.y <= bottomY;
      });
      const dir: 1 | -1 = proj.vx >= 0 ? 1 : -1;
      candidates.sort((a, b) => (a.x - b.x) * dir);
      for (const z of candidates) {
        proj.hitIds.push(z.id);
        proj.pierceLeft -= 1;
        applyDamageToZombie(state, z, proj.damage, dir, proj.knockback, proj.stun, rng);
        if (proj.pierceLeft <= 0) {
          remove = true;
          break;
        }
      }
    }

    if (remove) {
      state.projectiles.splice(i, 1);
    }
  }
}

function updateZombies(state: GameState, dt: number, rng: RngFn): void {
  const p = state.player;
  const roundBonusSpeed = Math.min(
    ZOMBIE_COMBAT.maxBonusSpeed,
    Math.max(0, state.round - 1) * ZOMBIE_COMBAT.speedPerRound,
  );

  for (let i = 0; i < state.zombies.length; i++) {
    const z = state.zombies[i];
    const spec = ZOMBIE_VARIANTS[z.variant];
    const targetSpeed = spec.speed + roundBonusSpeed;
    const dx = p.x - z.x;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(p.y - z.y);

    z.hitFlashTimer = Math.max(0, z.hitFlashTimer - dt);
    z.slamCooldown = Math.max(0, z.slamCooldown - dt);

    if (z.aiState === 'stunned') {
      z.stateTimer -= dt;
      z.vx *= Math.max(0, 1 - dt * 6);
      if (z.stateTimer <= 0) z.aiState = 'walk';
    } else if (z.aiState === 'slam_windup') {
      z.vx *= Math.max(0, 1 - dt * 10);
      z.stateTimer -= dt;
      if (z.stateTimer <= 0) {
        z.aiState = 'slam';
        z.vy = spec.hopVelocity;
        z.onGround = false;
        z.vx = z.facing * 120;
        z.punchDidHit = false;
      }
    } else if (z.aiState === 'slam') {
      if (z.onGround && !z.punchDidHit) {
        z.punchDidHit = true;
        spawnParticle(state, 'bubble_ring', z.x, ARENA.groundY - 12, 0, 0, ZOMBIE_COMBAT.slamRadius, '#ffd166', 0.4);
        state.screenShake = Math.max(state.screenShake, 8);
        pushEvent(state, { type: 'boss_slam', x: z.x, y: ARENA.groundY });
        if (absDx <= ZOMBIE_COMBAT.slamRadius && p.y >= ARENA.groundY - 48) {
          damageOrBouncePlayer(state, z, rng);
          if (state.mode !== 'playing') return;
        }
        z.aiState = 'recover';
        z.stateTimer = 0.85;
      }
    } else if (z.aiState === 'windup') {
      z.vx *= Math.max(0, 1 - dt * 10);
      z.stateTimer -= dt;
      if (z.stateTimer <= 0) {
        z.aiState = 'punch';
        z.stateTimer = ZOMBIE_COMBAT.punchDuration;
        z.punchDidHit = false;
        z.vx = z.facing * 170;
      }
    } else if (z.aiState === 'punch') {
      z.stateTimer -= dt;
      z.vx *= Math.max(0, 1 - dt * 7);

      const signedDx = (p.x - z.x) * z.facing;
      if (
        !z.punchDidHit &&
        signedDx >= -20 &&
        signedDx <= ZOMBIE_COMBAT.punchReachX + (z.variant === 'boss' ? 24 : 0) &&
        absDy <= ZOMBIE_COMBAT.punchReachY
      ) {
        z.punchDidHit = true;
        damageOrBouncePlayer(state, z, rng);
        if (state.mode !== 'playing') return;
      }

      if (z.stateTimer <= 0 && z.aiState === 'punch') {
        z.aiState = 'recover';
        z.stateTimer = ZOMBIE_COMBAT.recoverDuration;
      }
    } else if (z.aiState === 'recover') {
      z.vx *= Math.max(0, 1 - dt * 10);
      z.stateTimer -= dt;
      if (z.stateTimer <= 0) z.aiState = 'walk';
    } else {
      z.facing = dx >= 0 ? 1 : -1;
      const desiredVx = z.facing * targetSpeed;
      z.vx += (desiredVx - z.vx) * Math.min(1, dt * 8);
      z.walkPhase += dt * (z.variant === 'hopper' ? 9 : z.variant === 'boss' ? 5.2 : 6.2);

      if (z.variant === 'hopper' && z.onGround) {
        z.hopCooldown -= dt;
        if (z.hopCooldown <= 0) {
          z.vy = spec.hopVelocity;
          z.onGround = false;
          z.hopCooldown = 1.15 + rng() * 0.7;
        }
      }

      if (z.variant === 'boss' && z.slamCooldown <= 0 && absDx <= ZOMBIE_COMBAT.slamTriggerX && z.onGround) {
        z.aiState = 'slam_windup';
        z.stateTimer = ZOMBIE_COMBAT.slamWindupDuration;
        z.slamCooldown = 5.2;
        z.vx = 0;
        spawnCallout(state, 'MEGA BOING!', z.x, z.y - spec.height - 20, '#f08c00', 'pop', 0.75);
        pushEvent(state, { type: 'punch_windup', x: z.x, y: z.y - spec.height });
      } else if (absDx <= ZOMBIE_COMBAT.windupTriggerX + (z.variant === 'boss' ? 22 : 0) && absDy <= ZOMBIE_COMBAT.windupTriggerY) {
        z.aiState = 'windup';
        z.stateTimer = ZOMBIE_COMBAT.windupDuration;
        z.vx = 0;
        pushEvent(state, { type: 'punch_windup', x: z.x, y: z.y - spec.height });
      }
    }

    z.x += z.vx * dt;
    if (!z.onGround || z.vy < 0) {
      z.vy += PLAYER_CFG.gravity * dt;
      z.y += z.vy * dt;
      if (z.y >= ARENA.groundY) {
        z.y = ARENA.groundY;
        z.vy = 0;
        z.onGround = true;
      }
    }
  }

  // F-12 fix: run soft separation FIRST, then enforce arena wall clamping!
  for (let i = 0; i < state.zombies.length; i++) {
    const z = state.zombies[i];
    for (let j = i + 1; j < state.zombies.length; j++) {
      const other = state.zombies[j];
      const sep = z.x - other.x;
      if (Math.abs(sep) < 34) {
        const push = (34 - Math.abs(sep)) * 0.5;
        const dir = sep >= 0 ? 1 : -1;
        z.x += dir * push * dt * 6;
        other.x -= dir * push * dt * 6;
      }
    }
  }

  for (const z of state.zombies) {
    if (z.x < ARENA.minX - 18 && z.vx <= 0) {
      z.x = ARENA.minX - 18;
      if (z.vx < 0) z.vx = 0;
    } else if (z.x > ARENA.maxX + 18 && z.vx >= 0) {
      z.x = ARENA.maxX + 18;
      if (z.vx > 0) z.vx = 0;
    }
  }
}

function damageOrBouncePlayer(state: GameState, z: ZombieState, rng: RngFn): void {
  const p = state.player;
  const spec = ZOMBIE_VARIANTS[z.variant];
  if (p.bubbleShieldTimer > 0) {
    state.stickerTracker.dodges += 1;
    if (state.stickerTracker.dodges >= 3) unlockSticker(state, 'dodger');
    const bounceDir: 1 | -1 = z.x >= p.x ? 1 : -1;
    z.vx = bounceDir * POWERS.bubbleShield.bounceKnockback;
    z.aiState = 'stunned';
    z.stateTimer = z.variant === 'boss' ? 0.45 : POWERS.bubbleShield.bounceStun;
    spawnSparkleHit(state, p.x - bounceDir * 24, p.y - 52, '#72efdd', rng);
    spawnCallout(state, 'BOING!', z.x, z.y - spec.height - 14, '#1098ad', 'pop', 0.65);
    pushEvent(state, { type: 'shield_block', x: p.x, y: p.y - 52 });
  } else if (p.invulnTimer <= 0) {
    state.stickerTracker.tookDamageThisRound = true;
    p.hp = Math.max(0, p.hp - punchDamageForRound(state.round));
    p.invulnTimer = PLAYER_CFG.invulnDuration;
    const pushDir: 1 | -1 = p.x >= z.x ? 1 : -1;
    p.vx = pushDir * ZOMBIE_COMBAT.punchPlayerKnockback;
    p.vy = -190;
    p.onGround = false;
    state.screenShake = Math.max(state.screenShake, 7);
    spawnCallout(state, 'BONK!', p.x, p.y - 104, '#e67700', 'pop', 0.6);
    pushEvent(state, { type: 'punch_hit', x: p.x, y: p.y - 52 });

    if (p.hp <= 0) {
      state.bestPoints = Math.max(state.bestPoints, state.points);
      state.bestRound = Math.max(state.bestRound, state.round);
      state.mode = 'retry';
      pushEvent(state, { type: 'player_ko' });
    }
  }
}

function collectBubble(state: GameState, index: number, rng: RngFn): void {
  const p = state.player;
  const b = state.bubbles[index];
  if (b.kind === 'health') {
    const healAmt = state.round >= 5 ? BUBBLE_CFG.healAmount * 2 : BUBBLE_CFG.healAmount;
    const healed = Math.min(PLAYER_CFG.maxHp - p.hp, healAmt);
    p.hp = Math.min(PLAYER_CFG.maxHp, p.hp + healAmt);
    const label = healed >= 40 ? '+2 ♥' : healed > 0 ? '+1 ♥' : 'Sparkle!';
    spawnCallout(state, label, b.x, b.y - 24, '#e64980', 'pop', 0.75);
  } else if (b.kind === 'magnet') {
    p.magnetTimer = BUBBLE_CFG.magnetDuration;
    spawnCallout(state, 'MAGNET!', b.x, b.y - 24, '#1098ad', 'pop', 0.85);
  } else if (b.kind === 'turbo') {
    p.turboTimer = BUBBLE_CFG.turboDuration;
    spawnCallout(state, 'TURBO!', b.x, b.y - 24, '#f08c00', 'pop', 0.85);
  } else if (b.kind === 'mega') {
    p.megaHammerTimer = BUBBLE_CFG.megaDuration;
    spawnCallout(state, 'MEGA POWER!', b.x, b.y - 24, '#8d5cf6', 'pop', 0.9);
  } else if (b.kind === 'pet_super') {
    p.superPetTimer = BUBBLE_CFG.superPetDuration;
    state.pet.attackCooldown = 0;
    spawnCallout(state, 'SUPER PET!', state.pet.x, state.pet.y - 34, '#f08c00', 'pop', 0.95);
    spawnSparkleHit(state, state.pet.x, state.pet.y, '#ffd166', rng);
  } else {
    const healed = Math.min(PLAYER_CFG.maxHp - p.hp, BUBBLE_CFG.healAmount);
    p.hp = Math.min(PLAYER_CFG.maxHp, p.hp + BUBBLE_CFG.healAmount);
    spawnCallout(state, healed > 0 ? 'YUM! +1 ♥' : 'YUM! POP!', state.pet.x, state.pet.y - 34, '#e64980', 'pop', 0.9);
    spawnParticle(state, 'bubble_ring', state.pet.x, state.pet.y, 0, 0, 200, '#ff8cc6', 0.42);
    const targets = [...state.zombies];
    for (const z of targets) {
      if (Math.hypot(z.x - state.pet.x, (z.y - 46) - state.pet.y) <= 200) {
        const knockDir: 1 | -1 = z.x >= state.pet.x ? 1 : -1;
        applyDamageToZombie(state, z, 18, knockDir, 300, 0.7, rng);
      }
    }
  }
  state.stickerTracker.bubblesPopped += 1;
  if (state.stickerTracker.bubblesPopped >= 5) unlockSticker(state, 'bubble_popper');
  spawnParticle(state, 'bubble_ring', b.x, b.y, 0, 0, 44, '#72efdd', 0.35);
  spawnSparkleHit(state, b.x, b.y, '#72efdd', rng);
  pushEvent(state, { type: 'bubble_pop', x: b.x, y: b.y });
  state.bubbles.splice(index, 1);
}

function updateBubbles(state: GameState, dt: number, rng: RngFn): void {
  const p = state.player;
  const pCenterY = p.y - PLAYER_CFG.height * 0.5;

  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    if (b.falling) {
      b.y += b.vy * dt;
      b.x += Math.sin(b.bobPhase + state.time * 2.4) * 28 * dt;
      if (b.y >= b.baseY) {
        b.y = b.baseY;
        b.vy = 0;
        b.falling = false;
        spawnSparkleHit(state, b.x, b.y, '#ffd166', rng);
      }
    } else {
      b.age += dt;
      b.bobPhase += dt * 3.6;

      if (p.magnetTimer > 0) {
        const dx = p.x - b.x;
        const dy = pCenterY - b.baseY;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          b.x += (dx / dist) * Math.min(dist, 440 * dt);
        }
      }

      b.y = b.baseY + Math.sin(b.bobPhase) * 8;
    }

    const dist = Math.hypot(p.x - b.x, pCenterY - b.y);
    if (dist <= BUBBLE_CFG.pickupRadius) {
      collectBubble(state, i, rng);
      continue;
    }

    if (!b.falling && b.age >= b.lifespan) {
      spawnParticle(state, 'bubble_ring', b.x, b.y, 0, 0, 26, '#a5d8ff', 0.28);
      state.bubbles.splice(i, 1);
    }
  }
}

function updatePet(state: GameState, dt: number, rng: RngFn): void {
  const p = state.player;
  const pet = state.pet;
  pet.bobPhase += dt * 4.2;
  pet.attackCooldown = Math.max(0, pet.attackCooldown - dt);

  const isSuper = p.superPetTimer > 0;
  // Check for nearby floating bubbles (or falling pet treats!) to fetch for Ivy!
  let fetchIndex = -1;
  let fetchDist = isSuper ? 440 : 260;
  for (let i = 0; i < state.bubbles.length; i++) {
    const b = state.bubbles[i];
    const isPetTreat = b.kind === 'pet_super' || b.kind === 'pet_heal';
    const maxR = isPetTreat && !b.falling ? 520 : fetchDist;
    const d = Math.hypot(b.x - p.x, b.y - (p.y - 50));
    if (d < maxR && (fetchIndex === -1 || d < fetchDist)) {
      fetchDist = d;
      fetchIndex = i;
    }
  }

  if (fetchIndex !== -1) {
    pet.mode = 'fetch';
    const target = state.bubbles[fetchIndex];
    const dx = target.x - pet.x;
    const dy = target.y - pet.y;
    const dist = Math.hypot(dx, dy);
    pet.facing = dx >= 0 ? 1 : -1;
    if (dist <= 30) {
      collectBubble(state, fetchIndex, rng);
    } else {
      const spd = isSuper ? 520 : 370;
      pet.x += (dx / dist) * Math.min(dist, spd * dt);
      pet.y += (dy / dist) * Math.min(dist, spd * dt);
    }
    return;
  }

  pet.mode = 'follow';
  const targetX = p.x - p.facing * 56;
  const targetY = p.y - 74 + Math.sin(pet.bobPhase) * 9;
  pet.x += (targetX - pet.x) * Math.min(1, dt * 6);
  pet.y += (targetY - pet.y) * Math.min(1, dt * 6);
  pet.facing = p.facing;

  // Fire a tiny helpful sparkle puff (or rapid twin rainbow bolts when Super Pet is active!)
  if (state.mode === 'playing' && pet.attackCooldown <= 0 && state.zombies.length > 0) {
    let bestZ: ZombieState | null = null;
    let bestD = isSuper ? 440 : 260;
    for (const z of state.zombies) {
      const d = Math.abs(z.x - pet.x);
      if (d < bestD && z.x >= ARENA.minX - 10 && z.x <= ARENA.maxX + 10) {
        bestD = d;
        bestZ = z;
      }
    }
    if (bestZ) {
      const dir: 1 | -1 = bestZ.x >= pet.x ? 1 : -1;
      pet.facing = dir;
      pet.attackCooldown = isSuper ? 0.85 : 2.6;
      const offsets = isSuper ? [-10, 10] : [0];
      for (const oy of offsets) {
        state.projectiles.push({
          id: nextEntityId(state),
          weapon: 'pet',
          x: pet.x + dir * 16,
          y: pet.y + oy,
          vx: dir * (isSuper ? 820 : 640),
          vy: 0,
          damage: isSuper ? 22 : 14,
          knockback: isSuper ? 160 : 80,
          stun: isSuper ? 0.2 : 0.08,
          pierceLeft: 1,
          distanceLeft: isSuper ? 500 : 320,
          returning: false,
          rotation: 0,
          color: isSuper ? '#ffd166' : '#ff8cc6',
          hitIds: [],
        });
      }
      pushEvent(state, { type: 'pet_shoot', x: pet.x, y: pet.y });
    }
  }
}

function updateFlyingHats(state: GameState, dt: number): void {
  for (let i = state.flyingHats.length - 1; i >= 0; i--) {
    const h = state.flyingHats[i];
    h.age += dt;
    if (h.age >= h.lifespan) {
      state.flyingHats.splice(i, 1);
      continue;
    }
    h.x += h.vx * dt;
    h.vy += 880 * dt;
    h.y += h.vy * dt;
    h.rotation += h.vRot * dt;
  }
}

function updateEffects(state: GameState, dt: number): void {
  state.screenShake = Math.max(0, state.screenShake - dt * 28);
  state.pageFlipTimer = Math.max(0, state.pageFlipTimer - dt);
  if (state.stickerToast) {
    state.stickerToast.timer -= dt;
    if (state.stickerToast.timer <= 0) state.stickerToast = null;
  }

  updateFlyingHats(state, dt);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.age += dt;
    if (pt.age >= pt.lifespan) {
      state.particles.splice(i, 1);
      continue;
    }
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.kind === 'confetti' || pt.kind === 'star') {
      pt.vy += 420 * dt;
      pt.rotation += pt.vRot * dt;
    } else if (pt.kind === 'poof') {
      pt.vx *= Math.max(0, 1 - dt * 3);
      pt.vy *= Math.max(0, 1 - dt * 3);
    }
  }

  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.age += dt;
    if (c.age >= c.lifespan) {
      state.callouts.splice(i, 1);
      continue;
    }
    c.y += c.vy * dt;
    c.vy *= Math.max(0, 1 - dt * 2.5);
  }
}

function updatePlayerMovement(state: GameState, input: InputState, dt: number, rng: RngFn): void {
  const p = state.player;
  let moveDir = 0;
  if (input.left) moveDir -= 1;
  if (input.right) moveDir += 1;

  if (p.dashTimer > 0) {
    p.dashTimer = Math.max(0, p.dashTimer - dt);
    p.vx = p.dashDir * PLAYER_CFG.dashSpeed;
    if (rng() < 0.7) {
      spawnParticle(state, 'sparkle', p.x, p.y - 40, -p.dashDir * 60, (rng() - 0.5) * 60, 8, CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)], 0.25);
    }
  } else {
    const speed = PLAYER_CFG.moveSpeed * (p.turboTimer > 0 ? PLAYER_CFG.turboSpeedMultiplier : 1);
    const targetVx = moveDir * speed;
    p.vx += (targetVx - p.vx) * Math.min(1, dt * (p.onGround ? 18 : 10));
    if (p.turboTimer > 0 && Math.abs(p.vx) > 80 && rng() < 0.35) {
      spawnParticle(state, 'sparkle', p.x, p.y - 8, -p.vx * 0.15, -30, 6, '#ffd166', 0.22);
    }
  }

  if (input.aimX !== null && Math.abs(input.aimX - p.x) > 4) {
    p.facing = input.aimX >= p.x ? 1 : -1;
  } else if (moveDir !== 0 && p.dashTimer <= 0) {
    p.facing = moveDir > 0 ? 1 : -1;
  }

  if (input.jump && p.onGround) {
    p.vy = PLAYER_CFG.jumpVelocity;
    p.onGround = false;
  }

  p.x = Math.max(ARENA.minX, Math.min(ARENA.maxX, p.x + p.vx * dt));
  if (!p.onGround || p.vy < 0) {
    p.vy += PLAYER_CFG.gravity * dt;
    p.y += p.vy * dt;
    if (p.y >= ARENA.groundY) {
      p.y = ARENA.groundY;
      p.vy = 0;
      p.onGround = true;
    }
  }

  if (Math.abs(p.vx) > 20 && p.onGround) {
    p.walkPhase += dt * (p.turboTimer > 0 ? 15 : 11);
  }
}

export function stepGame(
  state: GameState,
  input: InputState,
  rawDt: number,
  rng: RngFn = Math.random,
): void {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  state.events = [];
  state.time += dt;

  if (state.mode === 'paused' || state.mode === 'title' || state.mode === 'retry') {
    updateEffects(state, dt);
    return;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    state.screenShake = Math.max(0, state.screenShake - dt * 16);
    return;
  }

  if (state.mode === 'round_clear') {
    updateWeaponReloads(state, dt);
    updatePlayerMovement(state, input, dt, rng);
    updateBubbles(state, dt, rng);
    updatePet(state, dt, rng);
    updateEffects(state, dt);
    state.roundClearTimer -= dt;
    if (state.roundClearTimer <= 0 || input.advance) {
      const healthCount = state.bubbles.filter((b) => b.kind === 'health').length;
      if (healthCount > 0) {
        state.player.hp = Math.min(PLAYER_CFG.maxHp, state.player.hp + healthCount * BUBBLE_CFG.healAmount);
      }
      state.player.hp = Math.min(PLAYER_CFG.maxHp, state.player.hp + BUBBLE_CFG.healAmount);
      state.roundStartPoints = state.points;
      setupRound(state, state.round + 1, rng, false);
      state.pageFlipTimer = ROUND_CFG.pageFlipDuration;
      pushEvent(state, { type: 'page_flip' });
    }
    return;
  }

  const p = state.player;
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.swingTimer = Math.max(0, p.swingTimer - dt);
  p.pocketFlashTimer = Math.max(0, p.pocketFlashTimer - dt);
  p.sparkleBlastCooldown = Math.max(0, p.sparkleBlastCooldown - dt);
  p.sparkleBlastFlash = Math.max(0, p.sparkleBlastFlash - dt);
  p.bubbleShieldCooldown = Math.max(0, p.bubbleShieldCooldown - dt);
  p.bubbleShieldTimer = Math.max(0, p.bubbleShieldTimer - dt);
  p.starRainCooldown = Math.max(0, p.starRainCooldown - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.magnetTimer = Math.max(0, p.magnetTimer - dt);
  p.turboTimer = Math.max(0, p.turboTimer - dt);
  p.megaHammerTimer = Math.max(0, p.megaHammerTimer - dt);
  p.superPetTimer = Math.max(0, p.superPetTimer - dt);

  updateWeaponReloads(state, dt);

  // Periodically parachute a cheerful Pet Power-Up down from the sky!
  state.skyDropTimer -= dt;
  if (state.skyDropTimer <= 0 && state.bubbles.length < BUBBLE_CFG.maxActive) {
    const kind: PickupKind = rng() < 0.55 ? 'pet_super' : 'pet_heal';
    const dropX = ARENA.minX + 120 + rng() * (ARENA.maxX - ARENA.minX - 240);
    spawnPickup(state, kind, dropX, rng, true);
    state.skyDropTimer =
      BUBBLE_CFG.skyDropMinInterval +
      rng() * (BUBBLE_CFG.skyDropMaxInterval - BUBBLE_CFG.skyDropMinInterval);
  }

  if (input.selectWeapon) {
    selectWeapon(state, input.selectWeapon);
  } else if (input.cycleWeapon !== 0) {
    cycleActiveWeapon(state, input.cycleWeapon);
  }

  const moveDir: -1 | 0 | 1 = input.left && !input.right ? -1 : input.right && !input.left ? 1 : 0;
  if (input.dash) triggerDash(state, moveDir);
  if (input.sparkleBlast) triggerSparkleBlast(state, rng);
  if (input.bubbleShield) triggerBubbleShield(state);
  if (input.starRain) triggerStarRain(state, rng);

  updatePlayerMovement(state, input, dt, rng);

  if (input.attack) triggerAttack(state, rng);
  if (p.swingTimer > 0) evaluateMeleeHits(state, rng);

  // Trickle spawn remaining zombies up to active cap
  if (state.spawnQueue.length > 0 && state.zombies.length < ZOMBIE_COMBAT.maxActive) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const variant = state.spawnQueue.shift()!;
      const side: -1 | 1 = rng() < 0.5 ? -1 : 1;
      spawnZombie(state, variant, side, rng);
      state.spawnTimer = Math.max(
        ROUND_CFG.minSpawnInterval,
        ROUND_CFG.baseSpawnInterval - (state.round - 1) * ROUND_CFG.spawnIntervalStep,
      );
    }
  }

  updateStarDrops(state, dt, rng);
  updateProjectiles(state, dt, rng);
  updateZombies(state, dt, rng);
  if (state.mode !== 'playing') {
    updateEffects(state, dt);
    return;
  }

  updateBubbles(state, dt, rng);
  updatePet(state, dt, rng);
  updateEffects(state, dt);

  if (state.spawnQueue.length === 0 && state.zombies.length === 0) {
    state.mode = 'round_clear';
    state.roundClearTimer = ROUND_CFG.clearBannerDuration;
    state.bestRound = Math.max(state.bestRound, state.round);
    state.bestPoints = Math.max(state.bestPoints, state.points);
    if (!state.stickerTracker.tookDamageThisRound) {
      unlockSticker(state, 'clean_sweep');
    }
    for (let i = 0; i < 28; i++) {
      spawnParticle(
        state,
        i % 3 === 0 ? 'star' : 'confetti',
        ARENA.width * (0.2 + rng() * 0.6),
        120 + rng() * 80,
        (rng() - 0.5) * 260,
        -120 - rng() * 140,
        10 + rng() * 6,
        CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        1.5 + rng() * 0.6,
        (rng() - 0.5) * 10,
      );
    }
    pushEvent(state, { type: 'round_clear' });
  }
}
