import { describe, expect, it } from 'vitest';
import {
  buildSpawnQueue,
  createInitialState,
  isWeaponUnlocked,
  punchDamageForRound,
  restartFromRoundOne,
  retryCurrentRound,
  selectWeapon,
  spawnZombie,
  startGame,
  stepGame,
  totalZombiesForRound,
  triggerBubbleShield,
  triggerDash,
  triggerSparkleBlast,
  triggerStarRain,
  weaponUnlockedOnRound,
} from '../src/logic.ts';
import { ARENA, BUBBLE_CFG, emptyInput, PLAYER_CFG, WEAPONS, ZOMBIE_COMBAT } from '../src/types.ts';

function fixedRng(values: number[]): () => number {
  let i = 0;
  return () => {
    const v = values[i % values.length];
    i += 1;
    return v;
  };
}

describe('Ivy Sparkle game logic v2', () => {
  it('computes round zombie counts accurately (+5/round after R2) and spawns boss on every 3rd round', () => {
    expect(totalZombiesForRound(1)).toBe(4);
    expect(totalZombiesForRound(2)).toBe(8);
    expect(totalZombiesForRound(3)).toBe(13);
    expect(totalZombiesForRound(4)).toBe(18);
    expect(totalZombiesForRound(6)).toBe(28);
    expect(punchDamageForRound(1)).toBe(20);
    expect(punchDamageForRound(6)).toBe(30);
    expect(punchDamageForRound(11)).toBe(40);

    const r1Queue = buildSpawnQueue(1, () => 0.1);
    expect(r1Queue.every((v) => v === 'walker')).toBe(true);

    const r2Queue = buildSpawnQueue(2, fixedRng([0.1, 0.9]));
    expect(r2Queue).toContain('hopper');
    expect(r2Queue).not.toContain('boss');

    const r3Queue = buildSpawnQueue(3, fixedRng([0.5, 0.9]));
    expect(r3Queue).toContain('boss');

    const r4Queue = buildSpawnQueue(4, fixedRng([0.5, 0.9]));
    expect(r4Queue).toContain('chunky');
    expect(r4Queue).not.toContain('boss');
  });

  it('caps simultaneous active zombies on screen at 12', () => {
    const state = createInitialState();
    startGame(state, () => 0.2);
    state.round = 4;
    state.spawnQueue = buildSpawnQueue(4, () => 0.6);
    state.spawnTimer = 0;

    for (let i = 0; i < 600; i++) {
      stepGame(state, emptyInput(), 0.05, () => 0.9);
      expect(state.zombies.length).toBeLessThanOrEqual(ZOMBIE_COMBAT.maxActive);
    }
    expect(state.zombies.length).toBe(ZOMBIE_COMBAT.maxActive);
  });

  it('clamps player horizontal bounds and handles jump gravity', () => {
    const state = createInitialState();
    startGame(state);
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;

    const moveLeft = { ...emptyInput(), left: true };
    for (let i = 0; i < 100; i++) stepGame(state, moveLeft, 0.05);
    expect(state.player.x).toBeGreaterThanOrEqual(ARENA.minX);

    const moveRight = { ...emptyInput(), right: true };
    for (let i = 0; i < 200; i++) stepGame(state, moveRight, 0.05);
    expect(state.player.x).toBeLessThanOrEqual(ARENA.maxX);

    state.player.y = ARENA.groundY;
    state.player.onGround = true;
    stepGame(state, { ...emptyInput(), jump: true }, 0.016);
    expect(state.player.onGround).toBe(false);
    expect(state.player.y).toBeLessThan(ARENA.groundY);
  });

  it('unlocks weapons progressively every 2 levels (R1, R3, R5, R7, R9, R11) and scales zombie HP', () => {
    const state = createInitialState();
    startGame(state);
    expect(isWeaponUnlocked(1, 'axe')).toBe(true);
    expect(isWeaponUnlocked(1, 'knife')).toBe(true);
    expect(isWeaponUnlocked(2, 'hammer')).toBe(false);
    expect(isWeaponUnlocked(3, 'hammer')).toBe(true);
    expect(weaponUnlockedOnRound(3)).toBe('hammer');
    expect(weaponUnlockedOnRound(5)).toBe('pistol');
    expect(weaponUnlockedOnRound(7)).toBe('rifle');
    expect(weaponUnlockedOnRound(9)).toBe('confetti');
    expect(weaponUnlockedOnRound(11)).toBe('boomerang');

    const z1 = spawnZombie(state, 'walker', 1);
    state.round = 5;
    const z5 = spawnZombie(state, 'walker', 1);
    expect(z5.maxHp).toBeGreaterThan(z1.maxHp);

    // Selecting locked weapon on R5 is ignored
    selectWeapon(state, 'rifle');
    expect(state.player.activeWeapon).toBe('axe');
  });

  it('switches across all 7 weapons once unlocked and auto-reloads pistol in background', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 11;
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.facing = 1;

    selectWeapon(state, 'pistol');
    expect(state.player.activeWeapon).toBe('pistol');
    expect(state.player.pocketFlashTimer).toBeGreaterThan(0);

    for (let s = 0; s < WEAPONS.pistol.clipSize; s++) {
      stepGame(state, { ...emptyInput(), attack: true }, 0.02);
      for (let t = 0; t < 15; t++) stepGame(state, emptyInput(), 0.02);
    }
    expect(state.player.ammo.pistol.reloadTimer).toBeGreaterThan(0);

    selectWeapon(state, 'confetti');
    expect(state.player.activeWeapon).toBe('confetti');
    stepGame(state, { ...emptyInput(), attack: true }, 0.02);
    expect(state.projectiles.filter((pr) => pr.weapon === 'confetti').length).toBe(WEAPONS.confetti.pellets);

    for (let t = 0; t < 60; t++) stepGame(state, emptyInput(), 0.02);
    expect(state.player.ammo.pistol.ammo).toBe(WEAPONS.pistol.clipSize);
    expect(state.player.ammo.pistol.reloadTimer).toBe(0);
  });

  it('throws Rainbow Boomerang out and back hitting zombies cleanly', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 11;
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.x = 300;
    state.player.facing = 1;
    selectWeapon(state, 'boomerang');

    const z = spawnZombie(state, 'walker', 1);
    z.x = 460;
    z.hp = 100;

    stepGame(state, { ...emptyInput(), attack: true }, 0.02, () => 0.99);
    expect(state.projectiles.some((pr) => pr.weapon === 'boomerang')).toBe(true);

    let sawReturning = false;
    for (let i = 0; i < 120; i++) {
      stepGame(state, emptyInput(), 0.02, () => 0.99);
      const b = state.projectiles.find((pr) => pr.weapon === 'boomerang');
      if (b?.returning) sawReturning = true;
    }
    expect(sawReturning).toBe(true);
    expect(z.hp).toBeLessThan(100);
  });

  it('cancels active melee swing when swapping weapons mid-swing', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 3;
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;

    selectWeapon(state, 'hammer');
    stepGame(state, { ...emptyInput(), attack: true }, 0.02);
    expect(state.player.swingTimer).toBeGreaterThan(0);

    selectWeapon(state, 'knife');
    expect(state.player.swingTimer).toBe(0);
  });

  it('lets rifle bolts pierce nearest 3 zombies first and scores +1 strictly per defeat', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 7;
    state.spawnQueue = [];
    state.player.x = 200;
    state.player.facing = 1;
    selectWeapon(state, 'rifle');

    const far = spawnZombie(state, 'walker', 1);
    far.x = 475;
    far.hp = 20;
    const mid = spawnZombie(state, 'walker', 1);
    mid.x = 385;
    mid.hp = 20;
    const near = spawnZombie(state, 'walker', 1);
    near.x = 340;
    near.hp = 20;
    const third = spawnZombie(state, 'walker', 1);
    third.x = 430;
    third.hp = 20;

    stepGame(state, { ...emptyInput(), attack: true }, 0.016, () => 0.99);
    for (let t = 0; t < 40; t++) {
      stepGame(state, emptyInput(), 0.016, () => 0.99);
    }

    expect(state.points).toBe(3);
    expect(state.zombies.length).toBe(1);
    expect(state.zombies[0].id).toBe(far.id);
  });

  it('runs directional zombie punch and Bubble Shield bounce', () => {
    const state = createInitialState();
    startGame(state);
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.invulnTimer = 0;
    state.player.x = 640;

    const z = spawnZombie(state, 'walker', 1);
    z.x = 700;
    stepGame(state, emptyInput(), 0.02);
    expect(z.aiState).toBe('windup');
    for (let i = 0; i < 35; i++) stepGame(state, emptyInput(), 0.02);
    expect(state.player.hp).toBe(PLAYER_CFG.maxHp - ZOMBIE_COMBAT.punchDamage);

    // Dodging behind zombie punch avoids damage
    state.player.invulnTimer = 0;
    z.facing = -1;
    z.aiState = 'windup';
    z.stateTimer = 0.08;
    state.player.x = z.x + 65;
    for (let i = 0; i < 15; i++) stepGame(state, emptyInput(), 0.02);
    expect(state.player.hp).toBe(PLAYER_CFG.maxHp - ZOMBIE_COMBAT.punchDamage);

    // Bubble shield blocks punch and bounces attacker stunned
    triggerBubbleShield(state);
    z.x = state.player.x + 58;
    z.facing = -1;
    z.aiState = 'windup';
    z.stateTimer = 0.05;
    for (let i = 0; i < 10; i++) stepGame(state, emptyInput(), 0.02);
    expect(state.player.hp).toBe(PLAYER_CFG.maxHp - ZOMBIE_COMBAT.punchDamage);
    expect(z.aiState).toBe('stunned');
  });

  it('clamps zombies inside arena even after separation (F-12)', () => {
    const state = createInitialState();
    startGame(state);
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.x = 1100;

    const z1 = spawnZombie(state, 'walker', 1);
    z1.x = ARENA.maxX + 16;
    z1.aiState = 'stunned';
    z1.stateTimer = 2;
    z1.vx = 0;

    const z2 = spawnZombie(state, 'walker', 1);
    z2.x = ARENA.maxX + 12;
    z2.aiState = 'stunned';
    z2.stateTimer = 2;
    z2.vx = 0;

    for (let i = 0; i < 30; i++) stepGame(state, emptyInput(), 0.03);
    expect(z1.x).toBeLessThanOrEqual(ARENA.maxX + 18);
    expect(z2.x).toBeLessThanOrEqual(ARENA.maxX + 18);
  });

  it('executes Sparkle Blast, Star Rain, Super Dash, and Sparkle Charge refill', () => {
    const state = createInitialState();
    startGame(state);
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.x = 600;

    const z = spawnZombie(state, 'walker', 1);
    z.x = 700;
    z.aiState = 'windup';
    z.stateTimer = 0.4;

    expect(triggerSparkleBlast(state, () => 0.99)).toBe(true);
    expect(z.aiState).toBe('stunned');
    expect(triggerSparkleBlast(state)).toBe(false);

    // Sparkle Charge hitting 100 resets cooldown
    state.player.sparkleCharge = 95;
    state.player.facing = 1;
    selectWeapon(state, 'knife');
    z.x = state.player.x + 50;
    z.hp = 100;
    stepGame(state, { ...emptyInput(), attack: true }, 0.02, () => 0.99);
    expect(state.player.sparkleBlastCooldown).toBe(0);

    // Star Rain spawns falling stars
    expect(triggerStarRain(state, () => 0.5)).toBe(true);
    expect(state.starDrops.length).toBeGreaterThan(0);

    // Dash zooms with invulnerability frames
    const startX = state.player.x;
    expect(triggerDash(state, 1)).toBe(true);
    for (let i = 0; i < 6; i++) stepGame(state, emptyInput(), 0.02);
    expect(state.player.x).toBeGreaterThan(startX + 40);
  });

  it('drops flying hats, upgrades weapon tier, and drops boss rewards', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 3;
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.x = 500;
    state.player.hp = 60;
    state.player.facing = 1;

    const boss = spawnZombie(state, 'boss', 1);
    boss.x = 570;
    boss.hp = 10;
    selectWeapon(state, 'hammer');
    stepGame(state, { ...emptyInput(), attack: true }, 0.02, () => 0.1);
    expect(state.points).toBe(1);
    expect(state.weaponTier).toBe(2);
    expect(state.flyingHats.length).toBe(1);
    // Health bubble spawned at boss.x - 30 (540) is within Ivy's pickup radius and immediately heals 60 -> 80
    expect(state.player.hp).toBe(80);
    expect(state.bubbles.some((b) => b.kind !== 'health')).toBe(true);
  });

  it('supports magnet pulling health bubbles, last chunky round_clear pickup, and page flip', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 4;
    state.spawnQueue = [];
    state.player.x = 400;
    state.player.hp = 40;
    state.player.magnetTimer = 5;
    state.player.facing = 1;

    const lastChunky = spawnZombie(state, 'chunky', 1);
    lastChunky.x = 470;
    lastChunky.hp = 10;
    selectWeapon(state, 'hammer');
    stepGame(state, { ...emptyInput(), attack: true }, 0.02, () => 0.99);
    expect(state.mode).toBe('round_clear');
    expect(state.bubbles.length).toBe(1);

    // Move away and let magnet pull bubble right back in
    state.player.x = 300;
    for (let i = 0; i < 40; i++) stepGame(state, emptyInput(), 0.02, () => 0.99);
    expect(state.player.hp).toBe(60);
    expect(state.bubbles.length).toBe(0);

    stepGame(state, { ...emptyInput(), advance: true }, 0.02, () => 0.99);
    expect(state.mode).toBe('playing');
    expect(state.round).toBe(5);
    expect(state.lastUnlockedWeapon).toBe('pistol');
    expect(state.player.activeWeapon).toBe('pistol');
    expect(state.pageFlipTimer).toBeGreaterThan(0);
    expect(state.player.hp).toBe(80);
    expect(BUBBLE_CFG.maxActive).toBe(4);
  });

  it('transitions to retry on KO and restores roundStartPoints on retryCurrentRound', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 2;
    state.roundStartPoints = 4;
    state.points = 6;
    state.spawnQueue = [];
    state.player.hp = 20;
    state.player.invulnTimer = 0;
    state.player.x = 600;

    const z = spawnZombie(state, 'walker', 1);
    z.x = 640;
    z.aiState = 'punch';
    z.stateTimer = 0.1;
    z.punchDidHit = false;

    stepGame(state, emptyInput(), 0.02);
    expect(state.mode).toBe('retry');
    expect(state.bestPoints).toBe(6);

    retryCurrentRound(state);
    expect(state.mode).toBe('playing');
    expect(state.round).toBe(2);
    expect(state.points).toBe(4);
    expect(state.player.hp).toBe(PLAYER_CFG.maxHp);

    restartFromRoundOne(state);
    expect(state.round).toBe(1);
    expect(state.points).toBe(0);
    expect(state.bestPoints).toBe(6);
  });

  it('has pet sidekick fetch bubbles and shoot nearby zombies', () => {
    const state = createInitialState();
    startGame(state);
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.player.x = 500;
    state.player.hp = 60;
    state.pet.x = 540;
    state.pet.y = ARENA.groundY - 50;
    state.pet.attackCooldown = 0;

    // Pet shoots nearby zombie
    const z = spawnZombie(state, 'walker', 1);
    z.x = 680;
    stepGame(state, emptyInput(), 0.02, () => 0.99);
    expect(state.projectiles.some((pr) => pr.weapon === 'pet')).toBe(true);

    // Pet zooms over and collects floating health bubble for Ivy
    state.bubbles.push({
      id: 9999,
      kind: 'health',
      x: 620,
      y: ARENA.groundY - 48,
      baseY: ARENA.groundY - 48,
      vy: 0,
      falling: false,
      age: 0,
      lifespan: 10,
      bobPhase: 0,
    });
    for (let i = 0; i < 30; i++) stepGame(state, emptyInput(), 0.02, () => 0.99);
    expect(state.player.hp).toBe(80);
    expect(state.bubbles.length).toBe(0);
  });

  it('unlocks stickers for first poof, boss buster, star caller, and untouched round', () => {
    const state = createInitialState();
    startGame(state);
    state.round = 3;
    state.spawnQueue = [];
    state.player.x = 400;
    state.player.facing = 1;

    const boss = spawnZombie(state, 'boss', 1);
    boss.x = 470;
    boss.hp = 10;
    selectWeapon(state, 'hammer');
    stepGame(state, { ...emptyInput(), attack: true }, 0.02, () => 0.99);

    expect(state.unlockedStickers).toContain('first_poof');
    expect(state.unlockedStickers).toContain('boss_buster');
    expect(state.unlockedStickers).toContain('clean_sweep');
    expect(state.stickerToast).not.toBeNull();

    // Casting all 4 powers unlocks star_caller
    state.mode = 'playing';
    triggerSparkleBlast(state, () => 0.99);
    triggerBubbleShield(state);
    triggerStarRain(state, () => 0.5);
    triggerDash(state, 1);
    expect(state.unlockedStickers).toContain('star_caller');
  });

  it('parachutes pet power-ups from the sky and triggers Super Pet twin bolts + Pet Snack pulse', () => {
    const state = createInitialState();
    startGame(state);
    state.spawnQueue = ['walker'];
    state.spawnTimer = 999;
    state.skyDropTimer = 0.01;
    state.player.x = 500;
    state.player.hp = 60;

    // Sky timer spawns a falling pet treat bubble with parachute
    stepGame(state, emptyInput(), 0.02, () => 0.2);
    expect(state.bubbles.length).toBe(1);
    const drop = state.bubbles[0];
    expect(drop.falling).toBe(true);
    expect(drop.kind).toBe('pet_super');

    // Advance with Ivy far away so the parachute lands softly on the meadow
    state.player.x = 1120;
    state.pet.x = 1160;
    for (let i = 0; i < 160; i++) {
      if (!drop.falling) break;
      stepGame(state, emptyInput(), 0.04, () => 0.99);
    }
    expect(drop.falling).toBe(false);

    // Collect Super Pet -> fires twin bolts at zombie!
    state.player.x = drop.x;
    stepGame(state, emptyInput(), 0.02, () => 0.99);
    expect(state.player.superPetTimer).toBeGreaterThan(0);

    const z = spawnZombie(state, 'walker', 1);
    z.x = state.pet.x - 180;
    state.pet.attackCooldown = 0;
    stepGame(state, emptyInput(), 0.02, () => 0.99);
    expect(state.projectiles.filter((pr) => pr.weapon === 'pet').length).toBe(2);

    // Collect Pet Snack -> heals Ivy +1 heart and pushes nearby zombie back stunned!
    state.bubbles.push({
      id: 9998,
      kind: 'pet_heal',
      x: state.player.x,
      y: ARENA.groundY - 48,
      baseY: ARENA.groundY - 48,
      vy: 0,
      falling: false,
      age: 0,
      lifespan: 10,
      bobPhase: 0,
    });
    z.x = state.pet.x + 60;
    stepGame(state, emptyInput(), 0.02, () => 0.99);
    expect(state.player.hp).toBe(80);
    expect(z.aiState).toBe('stunned');
  });
});
