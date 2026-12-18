import {
  ARENA,
  BUBBLE_CFG,
  DEFAULT_OUTFIT,
  DRESS_OPTIONS,
  ROUND_CFG,
  WEAPONS,
  ZOMBIE_VARIANTS,
  type CalloutState,
  type FlyingHatState,
  type GameState,
  type HealthBubbleState,
  type OutfitConfig,
  type ParticleState,
  type PetKind,
  type PetState,
  type PlayerState,
  type StarRainDropState,
  type WeaponId,
  type ZombieState,
} from './types.ts';

const INK = '#2f293d';
const FONT_STACK = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", system-ui, sans-serif';

interface SkyTheme {
  paper: string;
  line: string;
  margin: string;
  grass: string;
  grassDark: string;
  cloud: string;
}

function skyForRound(round: number): SkyTheme {
  const phase = Math.floor((Math.max(1, round) - 1) / 2) % 4;
  if (phase === 0) {
    return {
      paper: '#fffdf6',
      line: 'rgba(130, 178, 224, 0.34)',
      margin: 'rgba(244, 155, 180, 0.55)',
      grass: '#b7e4c7',
      grassDark: '#74c69d',
      cloud: '#f2f7ff',
    };
  }
  if (phase === 1) {
    return {
      paper: '#fff3e6',
      line: 'rgba(235, 165, 140, 0.32)',
      margin: 'rgba(244, 140, 150, 0.55)',
      grass: '#c7e8b5',
      grassDark: '#8ecae6',
      cloud: '#fff0f3',
    };
  }
  if (phase === 2) {
    return {
      paper: '#f3edff',
      line: 'rgba(165, 150, 220, 0.32)',
      margin: 'rgba(218, 150, 215, 0.5)',
      grass: '#b8e0d2',
      grassDark: '#95b8d1',
      cloud: '#e8e0ff',
    };
  }
  return {
    paper: '#fff4fa',
    line: 'rgba(180, 170, 235, 0.3)',
    margin: 'rgba(255, 180, 140, 0.52)',
    grass: '#c8f2dc',
    grassDark: '#96e6c1',
    cloud: '#fffaf0',
  };
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
  }

  public render(state: GameState, outfit: OutfitConfig = DEFAULT_OUTFIT): void {
    const ctx = this.ctx;
    const sky = skyForRound(state.mode === 'title' ? 1 : state.round);
    ctx.save();

    if (state.screenShake > 0.2) {
      const mag = state.screenShake;
      ctx.translate(Math.sin(state.time * 61) * mag, Math.cos(state.time * 53) * mag * 0.65);
    }

    this.drawNotebookBackground(ctx, state.time, sky);
    this.drawGroundDoodles(ctx, state.time, sky);

    if (state.player.sparkleBlastFlash > 0) {
      this.drawSparkleBlastRing(ctx, state.player);
    }

    for (const drop of state.starDrops) {
      this.drawStarRainDrop(ctx, drop, state.time);
    }

    for (const bubble of state.bubbles) {
      this.drawPickupBubble(ctx, bubble, state.time);
    }

    if (state.mode === 'title') {
      this.drawTitleDiorama(ctx, state.time, outfit);
    } else {
      for (const zombie of state.zombies) {
        this.drawZombie(ctx, zombie, state.time);
      }
      this.drawPet(ctx, state.pet, outfit.pet, state.time, state.player.superPetTimer > 0);
      this.drawPlayer(ctx, state.player, state.time, state.zombies, outfit, true, state.round);
    }

    for (const hat of state.flyingHats) {
      this.drawFlyingHat(ctx, hat);
    }

    for (const proj of state.projectiles) {
      this.drawProjectile(ctx, proj);
    }

    for (const pt of state.particles) {
      this.drawParticle(ctx, pt);
    }

    for (const callout of state.callouts) {
      this.drawCallout(ctx, callout);
    }

    if (state.pageFlipTimer > 0) {
      this.drawPageFlip(ctx, state.pageFlipTimer / ROUND_CFG.pageFlipDuration, sky);
    }

    ctx.restore();
  }

  private drawNotebookBackground(ctx: CanvasRenderingContext2D, time: number, sky: SkyTheme): void {
    ctx.fillStyle = sky.paper;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);

    ctx.strokeStyle = sky.line;
    ctx.lineWidth = 1.5;
    for (let y = 52; y < ARENA.groundY; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA.width, y);
      ctx.stroke();
    }

    ctx.strokeStyle = sky.margin;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(74, 0);
    ctx.lineTo(74, ARENA.height);
    ctx.stroke();

    for (let y = 96; y < ARENA.height - 60; y += 160) {
      ctx.fillStyle = '#efe9f7';
      ctx.strokeStyle = 'rgba(47, 41, 61, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(34, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    this.drawDoodleCloud(ctx, 210 + Math.sin(time * 0.2) * 14, 128, 1.0, sky.cloud);
    this.drawDoodleCloud(ctx, 640 + Math.cos(time * 0.16) * 18, 96, 0.85, sky.cloud);
    this.drawDoodleCloud(ctx, 1020 + Math.sin(time * 0.18 + 1) * 12, 146, 1.08, sky.cloud);

    // Drifting doodle butterflies
    const bColors = ['#ff8cc6', '#72efdd', '#ffd166'];
    for (let i = 0; i < 3; i++) {
      const bx = ((time * (26 + i * 7) + i * 420) % (ARENA.width + 120)) - 60;
      const by = 225 + i * 58 + Math.sin(time * 3 + i * 2) * 18;
      this.drawButterfly(ctx, bx, by, time * 11 + i, bColors[i]);
    }

    const stars = [
      [140, 210],
      [390, 175],
      [510, 240],
      [840, 160],
      [1150, 220],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      const pulse = 0.75 + Math.sin(time * 2.2 + i * 1.4) * 0.25;
      this.drawStarShape(ctx, sx, sy, 8 * pulse, 3.6 * pulse, '#ffe082', 'rgba(47,41,61,0.35)', 1.5);
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(130, 120, 155, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(86, ARENA.groundY - 46);
    ctx.lineTo(ARENA.width - 30, ARENA.groundY - 46);
    ctx.moveTo(86, ARENA.groundY - 24);
    ctx.lineTo(ARENA.width - 30, ARENA.groundY - 24);
    ctx.stroke();
    for (let x = 110; x < ARENA.width - 40; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA.groundY - 64);
      ctx.lineTo(x + 8, ARENA.groundY - 72);
      ctx.lineTo(x + 16, ARENA.groundY - 64);
      ctx.lineTo(x + 16, ARENA.groundY);
      ctx.moveTo(x, ARENA.groundY - 64);
      ctx.lineTo(x, ARENA.groundY);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawButterfly(ctx: CanvasRenderingContext2D, x: number, y: number, flapPhase: number, color: string): void {
    const flap = Math.abs(Math.sin(flapPhase)) * 0.8 + 0.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(47,41,61,0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-6 * flap, -3, 7 * flap, 5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(6 * flap, -3, 7 * flap, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillRect(-1.2, -5, 2.4, 9);
    ctx.restore();
  }

  private drawDoodleCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, fill: string): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = fill;
    ctx.strokeStyle = 'rgba(105, 126, 168, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-28, 8, 22, Math.PI * 0.5, Math.PI * 1.65);
    ctx.arc(0, -10, 28, Math.PI * 1.05, Math.PI * 1.9);
    ctx.arc(30, 8, 22, Math.PI * 1.35, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawGroundDoodles(ctx: CanvasRenderingContext2D, time: number, sky: SkyTheme): void {
    ctx.fillStyle = sky.grass;
    ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);

    ctx.fillStyle = sky.grassDark;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, ARENA.groundY, ARENA.width, 16);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, ARENA.groundY);
    for (let x = 0; x <= ARENA.width; x += 32) {
      ctx.lineTo(x, ARENA.groundY + Math.sin(x * 0.04) * 2);
    }
    ctx.stroke();

    const flowerColors = ['#ffd6e7', '#fff0bf', '#e2d4ff', '#ffffff'];
    for (let i = 0; i < 12; i++) {
      const fx = 110 + i * 98;
      const fy = ARENA.groundY + 26 + (i % 3) * 14;
      const sway = Math.sin(time * 2 + i) * 2;
      ctx.strokeStyle = '#40916c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 10);
      ctx.lineTo(fx + sway, fy - 4);
      ctx.stroke();
      ctx.fillStyle = flowerColors[i % flowerColors.length];
      ctx.strokeStyle = 'rgba(47,41,61,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(fx + sway, fy - 6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(fx + sway, fy - 6, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawTitleDiorama(ctx: CanvasRenderingContext2D, time: number, outfit: OutfitConfig): void {
    const demoZombies: Array<{ x: number; variant: 'walker' | 'hopper' | 'chunky'; phase: number }> = [
      { x: 185, variant: 'walker', phase: 0.2 },
      { x: 255, variant: 'walker', phase: 1.4 },
      { x: 325, variant: 'walker', phase: 2.3 },
      { x: 430, variant: 'walker', phase: 0.9 },
    ];
    for (let i = 0; i < demoZombies.length; i++) {
      const dz = demoZombies[i];
      this.drawZombie(
        ctx,
        {
          id: i + 1,
          variant: dz.variant,
          x: dz.x,
          y: ARENA.groundY,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: true,
          hp: 40,
          maxHp: 40,
          aiState: 'walk',
          stateTimer: 0,
          hitFlashTimer: 0,
          punchDidHit: false,
          walkPhase: time * 3.5 + dz.phase,
          hopCooldown: 1,
          slamCooldown: 3,
          hatPopped: false,
          eyeSeed: i * 0.27,
        },
        time,
      );
    }

    const demoIvy: PlayerState = {
      x: 920,
      y: ARENA.groundY,
      vx: 0,
      vy: 0,
      facing: -1,
      onGround: true,
      hp: 100,
      maxHp: 100,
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
      walkPhase: time * 2,
      ammo: {
        axe: { ammo: 0, reloadTimer: 0 },
        knife: { ammo: 0, reloadTimer: 0 },
        hammer: { ammo: 0, reloadTimer: 0 },
        pistol: { ammo: 8, reloadTimer: 0 },
        rifle: { ammo: 10, reloadTimer: 0 },
        confetti: { ammo: 5, reloadTimer: 0 },
        boomerang: { ammo: 0, reloadTimer: 0 },
      },
    };
    // F-13 fix: suppress overhead name tag on title diorama so "haaa yaa!" never touches it
    this.drawPet(
      ctx,
      {
        x: 990,
        y: ARENA.groundY - 82 + Math.sin(time * 3.5) * 8,
        facing: -1,
        bobPhase: time * 4,
        attackCooldown: 1,
        mode: 'follow',
      },
      outfit.pet,
      time,
      false,
    );
    this.drawPlayer(ctx, demoIvy, time, [], outfit, false, 6);
    this.drawCallout(ctx, {
      id: 999,
      text: 'haaa yaa!',
      x: 878,
      y: ARENA.groundY - 132 + Math.sin(time * 3) * 4,
      vy: 0,
      color: '#7048e8',
      style: 'speech',
      age: 0.2,
      lifespan: 2,
    });
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    p: PlayerState,
    time: number,
    zombies: readonly ZombieState[],
    outfit: OutfitConfig,
    showNameTag: boolean,
    round: number,
  ): void {
    const blink = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0;
    const bounce = p.onGround ? Math.abs(Math.sin(p.walkPhase)) * 5 : 0;
    const squashX = p.onGround ? 1 + Math.sin(p.walkPhase * 2) * 0.03 : 0.94;
    const squashY = p.onGround ? 1 - Math.sin(p.walkPhase * 2) * 0.03 : 1.08;
    const dressSwatch = DRESS_OPTIONS.find((d) => d.id === outfit.dress)?.swatch ?? '#f3d9fa';

    ctx.fillStyle = 'rgba(47, 41, 61, 0.14)';
    ctx.beginPath();
    ctx.ellipse(p.x, ARENA.groundY + 3, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(p.x, p.y - bounce);
    ctx.scale(p.facing * squashX, squashY);
    if (blink) ctx.globalAlpha = 0.55;

    // Fairy wings behind Ivy when equipped!
    if (outfit.accessory === 'wings') {
      const flutter = Math.sin(time * 12) * 0.14;
      ctx.save();
      ctx.translate(-12, -52);
      ctx.rotate(-0.2 + flutter);
      ctx.fillStyle = 'rgba(229, 219, 255, 0.85)';
      ctx.strokeStyle = '#9775fa';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-18, -12, 22, 12, -0.4, 0, Math.PI * 2);
      ctx.ellipse(-14, 10, 15, 9, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const legSwing = Math.sin(p.walkPhase) * 9;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.lineTo(-10 - legSwing, -4);
    ctx.moveTo(10, -24);
    ctx.lineTo(10 + legSwing, -4);
    ctx.stroke();

    ctx.fillStyle = p.turboTimer > 0 ? '#ffd166' : '#9d7fe8';
    ctx.beginPath();
    ctx.ellipse(-6 - legSwing, -3, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(14 + legSwing, -3, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair back
    ctx.fillStyle = '#704843';
    ctx.beginPath();
    ctx.moveTo(-16, -78);
    ctx.quadraticCurveTo(-30, -56, -24, -36);
    ctx.quadraticCurveTo(-12, -40, -10, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Custom Dress with LOTS of pockets!
    ctx.fillStyle = dressSwatch;
    ctx.beginPath();
    ctx.moveTo(-14, -62);
    ctx.lineTo(14, -62);
    ctx.lineTo(31, -17);
    ctx.quadraticCurveTo(0, -11, -31, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute sash belt
    ctx.fillStyle = '#9d7fe8';
    ctx.fillRect(-15, -56, 30, 8);
    ctx.strokeRect(-15, -56, 30, 8);

    // 7 tiny stitched dress pockets with weapons peeking right out!
    const pocketLayout: Array<{ x: number; y: number; w: number; h: number; weapon: WeaponId }> = [
      { x: -24, y: -41, w: 11, h: 11, weapon: 'axe' },
      { x: -12, y: -40, w: 11, h: 11, weapon: 'knife' },
      { x: 0, y: -40, w: 11, h: 11, weapon: 'hammer' },
      { x: 12, y: -41, w: 11, h: 11, weapon: 'pistol' },
      { x: -19, y: -26, w: 12, h: 10, weapon: 'rifle' },
      { x: -6, y: -26, w: 12, h: 10, weapon: 'confetti' },
      { x: 7, y: -26, w: 12, h: 10, weapon: 'boomerang' },
    ];
    for (const pk of pocketLayout) {
      const isSelected = p.activeWeapon === pk.weapon;
      const isFlashing = p.pocketFlashTimer > 0 && p.pocketFlashWeapon === pk.weapon;
      const spec = WEAPONS[pk.weapon];
      ctx.save();
      if (isFlashing) {
        ctx.translate(pk.x + pk.w * 0.5, pk.y + pk.h * 0.5);
        ctx.scale(1.3, 1.3);
        ctx.translate(-(pk.x + pk.w * 0.5), -(pk.y + pk.h * 0.5));
      }

      // Tiny weapon handle peeking out when unlocked and stowed inside pocket!
      const unlocked = round >= spec.unlockRound;
      if (!isSelected && unlocked) {
        ctx.fillStyle = spec.accentColor;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.fillRect(pk.x + pk.w * 0.5 - 2, pk.y - 4, 4, 6);
        ctx.strokeRect(pk.x + pk.w * 0.5 - 2, pk.y - 4, 4, 6);
      }

      ctx.fillStyle = unlocked ? spec.pocketColor : '#e9ecef';
      ctx.strokeStyle = isSelected ? spec.accentColor : INK;
      ctx.lineWidth = isSelected ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.roundRect(pk.x, pk.y, pk.w, pk.h, [2, 2, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Custom pocket pattern!
      if (outfit.pattern === 'polka') {
        ctx.fillStyle = spec.accentColor;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(pk.x + 3.5, pk.y + 6.5, 1.4, 0, Math.PI * 2);
        ctx.arc(pk.x + pk.w - 3.5, pk.y + 6.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (outfit.pattern === 'stripes') {
        ctx.strokeStyle = spec.accentColor;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pk.x + 2, pk.y + 6.5);
        ctx.lineTo(pk.x + pk.w - 2, pk.y + 6.5);
        ctx.stroke();
      } else if (outfit.pattern === 'stars') {
        this.drawStarShape(ctx, pk.x + pk.w * 0.5, pk.y + 6.5, 2.8, 1.3, '#ffd166', INK, 0.7);
      }

      ctx.setLineDash([2, 1.5]);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pk.x + 1.5, pk.y + 2.5);
      ctx.lineTo(pk.x + pk.w - 1.5, pk.y + 2.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Back arm
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -58);
    ctx.lineTo(-22, -44);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#ffe5cf';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -78, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair bangs
    ctx.fillStyle = '#704843';
    ctx.beginPath();
    ctx.arc(0, -82, 19, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(8, -78, 2, -80);
    ctx.quadraticCurveTo(-5, -75, -12, -82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    this.drawAccessory(ctx, outfit.accessory);

    // Eyes & smile
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(5, -77, 2.7, 0, Math.PI * 2);
    ctx.arc(13, -77, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(6, -78, 1, 0, Math.PI * 2);
    ctx.arc(14, -78, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 168, 196, 0.65)';
    ctx.beginPath();
    ctx.ellipse(3, -71, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(9, -71, 4.5, 0.15, Math.PI * 0.85);
    ctx.stroke();

    this.drawHeldWeapon(ctx, p);
    ctx.restore();

    if (p.bubbleShieldTimer > 0) {
      const pulse = 1 + Math.sin(time * 8) * 0.04;
      const warn = p.bubbleShieldTimer < 1.0 && Math.floor(time * 12) % 2 === 0;
      ctx.save();
      ctx.translate(p.x, p.y - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = warn ? 'rgba(114, 239, 221, 0.12)' : 'rgba(114, 239, 221, 0.24)';
      ctx.strokeStyle = warn ? '#74c0fc' : '#22b8cf';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, -8, 46, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    }

    const crowded = zombies.some((z) => Math.abs(z.x - p.x) < 140);
    if (showNameTag && p.bubbleShieldTimer <= 0 && p.invulnTimer <= 0 && !crowded) {
      ctx.save();
      ctx.font = `700 13px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(112, 72, 232, 0.82)';
      ctx.fillText('Ivy Sparkle', p.x, p.y - 120 - bounce);
      ctx.restore();
    }
  }

  private drawAccessory(ctx: CanvasRenderingContext2D, accessory: OutfitConfig['accessory']): void {
    if (accessory === 'bow') {
      ctx.fillStyle = '#ff8cc6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(-11, -94, 7, 4.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(2, -94, 7, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd6e7';
      ctx.beginPath();
      ctx.arc(-4.5, -94, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (accessory === 'tiara') {
      ctx.fillStyle = '#72efdd';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -92);
      ctx.lineTo(-6, -104);
      ctx.lineTo(0, -96);
      ctx.lineTo(6, -108);
      ctx.lineTo(12, -92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (accessory === 'crown') {
      ctx.fillStyle = '#fcc419';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-13, -92);
      ctx.lineTo(-14, -107);
      ctx.lineTo(-5, -99);
      ctx.lineTo(0, -112);
      ctx.lineTo(6, -99);
      ctx.lineTo(14, -107);
      ctx.lineTo(12, -92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff8cc6';
      ctx.beginPath();
      ctx.arc(0, -97, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      this.drawStarShape(ctx, -4, -95, 9, 4, '#ffd166', INK, 2);
    }
  }

  private drawHeldWeapon(ctx: CanvasRenderingContext2D, p: PlayerState): void {
    const spec = WEAPONS[p.activeWeapon];
    const swinging = p.swingTimer > 0 && p.swingWeapon === p.activeWeapon;
    const progress = swinging ? 1 - p.swingTimer / spec.swingDuration : 0;

    ctx.save();
    ctx.translate(12, -52);

    if (spec.kind === 'melee') {
      let angle = -0.35;
      if (swinging) {
        if (spec.id === 'knife') {
          ctx.translate(Math.sin(progress * Math.PI) * 32, 0);
          angle = 0;
        } else if (spec.id === 'hammer') {
          angle = -1.7 + progress * 2.7;
        } else {
          angle = -1.4 + progress * 2.4;
        }
      }
      ctx.rotate(angle);

      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();

      if (spec.id === 'axe') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(10, 18);
        ctx.lineTo(20, -48);
        ctx.stroke();
        ctx.strokeStyle = '#c28e5c';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(10, 18);
        ctx.lineTo(20, -48);
        ctx.stroke();
        ctx.fillStyle = '#d0bfff';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(18, -46);
        ctx.quadraticCurveTo(64, -52, 58, -14);
        ctx.quadraticCurveTo(38, -28, 17, -26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (spec.id === 'knife') {
        ctx.fillStyle = '#74c0fc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.8;
        ctx.fillRect(8, -5, 16, 9);
        ctx.strokeRect(8, -5, 16, 9);
        ctx.fillStyle = '#e7f5ff';
        ctx.beginPath();
        ctx.moveTo(24, -5);
        ctx.lineTo(54, -1);
        ctx.lineTo(24, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const isMega = p.megaHammerTimer > 0;
        const mScale = isMega ? 1.45 : 1;
        ctx.scale(mScale, mScale);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(12, 16);
        ctx.lineTo(18, -46);
        ctx.stroke();
        ctx.fillStyle = isMega ? '#ff8cc6' : '#ffd166';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(0, -64, 42, 24, 6);
        ctx.fill();
        ctx.stroke();
        this.drawStarShape(ctx, 21, -52, 7, 3, '#fff9db', INK, 1.4);
      }

      ctx.restore();
      if (swinging && spec.id !== 'knife') {
        ctx.save();
        ctx.translate(16, -52);
        ctx.strokeStyle =
          spec.id === 'hammer' && p.megaHammerTimer > 0
            ? 'rgba(255, 140, 198, 0.85)'
            : spec.id === 'hammer'
              ? 'rgba(255, 209, 102, 0.78)'
              : 'rgba(157, 127, 232, 0.72)';
        ctx.lineWidth = 9 * (1 - progress * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, spec.range * 0.62, -1.25, -1.25 + progress * 2.2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (spec.id === 'boomerang') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(16, -4);
      ctx.stroke();
      ctx.save();
      ctx.translate(22, -8);
      ctx.rotate(-0.4);
      ctx.strokeStyle = '#ff8cc6';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 8, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 8, 16, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      return;
    }

    const recoil = swinging ? (1 - progress) * 8 : 0;
    ctx.translate(-recoil, 0);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();

    if (spec.id === 'pistol') {
      ctx.fillStyle = '#63e6be';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(12, -10, 26, 12, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#20c997';
      ctx.fillRect(14, 2, 9, 12);
      ctx.strokeRect(14, 2, 9, 12);
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.arc(38, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (spec.id === 'confetti') {
      ctx.fillStyle = '#ff8cc6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12, -9);
      ctx.lineTo(44, -14);
      ctx.lineTo(44, 8);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(22, -9, 7, 13);
      ctx.strokeRect(22, -9, 7, 13);
    } else {
      ctx.fillStyle = '#b197fc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(6, -9, 52, 11, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#845ef7';
      ctx.beginPath();
      ctx.roundRect(-8, -6, 16, 12, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.roundRect(22, -18, 18, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#72efdd';
      ctx.beginPath();
      ctx.arc(58, -4, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (swinging && progress < 0.45) {
      const tipX = spec.id === 'rifle' ? 68 : 50;
      this.drawStarShape(ctx, tipX, -4, 14, 5, '#ffe066', '#ff8cc6', 2);
    }
    ctx.restore();
  }

  private drawZombie(ctx: CanvasRenderingContext2D, z: ZombieState, time: number): void {
    const spec = ZOMBIE_VARIANTS[z.variant];
    const bounce = z.onGround ? Math.abs(Math.sin(z.walkPhase)) * 4.5 : 0;
    const tilt =
      z.aiState === 'windup' || z.aiState === 'slam_windup'
        ? -0.22 * z.facing
        : z.aiState === 'punch'
          ? 0.2 * z.facing
          : Math.sin(z.walkPhase) * 0.06;
    const scale =
      z.variant === 'boss' ? 1.56 : z.variant === 'chunky' ? 1.18 : z.variant === 'hopper' ? 0.94 : 1.0;

    ctx.fillStyle = 'rgba(47, 41, 61, 0.14)';
    ctx.beginPath();
    ctx.ellipse(z.x, ARENA.groundY + 3, 24 * scale, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(z.x, z.y - bounce);
    if (z.aiState === 'windup' || z.aiState === 'slam_windup') {
      ctx.translate(Math.sin(time * 55) * 2.8, 0);
    }
    ctx.rotate(tilt);
    ctx.scale(z.facing * scale, scale);

    const hitFlash = z.hitFlashTimer > 0;
    const bodyFill = hitFlash ? '#fff9db' : spec.shirtColor;
    const skinFill = hitFlash ? '#fff9db' : spec.skinColor;
    const legSwing = Math.sin(z.walkPhase) * 7;

    if (z.variant === 'boss') {
      ctx.fillStyle = '#ff8cc6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -58);
      ctx.lineTo(-34, -12);
      ctx.lineTo(0, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9, -24);
    ctx.lineTo(-9 - legSwing, -3);
    ctx.moveTo(9, -24);
    ctx.lineTo(9 + legSwing, -3);
    ctx.stroke();

    ctx.fillStyle = z.variant === 'boss' ? '#ffd166' : '#748ffc';
    ctx.beginPath();
    ctx.ellipse(-6 - legSwing, -3, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(12 + legSwing, -3, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bodyFill;
    ctx.beginPath();
    ctx.roundRect(-18, -60, 36, 40, 10);
    ctx.fill();
    ctx.stroke();

    if (z.variant === 'boss') {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-2, -52);
      ctx.lineTo(-10, -57);
      ctx.lineTo(-10, -47);
      ctx.closePath();
      ctx.moveTo(2, -52);
      ctx.lineTo(10, -57);
      ctx.lineTo(10, -47);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(47,41,61,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -42);
      ctx.lineTo(4, -38);
      ctx.moveTo(-4, -46);
      ctx.lineTo(-1, -34);
      ctx.stroke();
    }

    ctx.fillStyle = skinFill;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -76, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (spec.hatColor && !z.hatPopped) {
      this.drawHatShape(ctx, z.variant, spec.hatColor);
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(2, -79, 8.2, 0, Math.PI * 2);
    ctx.arc(14, -77, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(4.5, -79 + Math.sin(z.eyeSeed * 6) * 1.5, 3, 0, Math.PI * 2);
    ctx.arc(15.5, -77, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    if (z.aiState === 'windup' || z.aiState === 'punch' || z.aiState === 'slam_windup') {
      ctx.fillStyle = '#5f5270';
      ctx.arc(8, -66, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.moveTo(0, -66);
      ctx.quadraticCurveTo(8, -61, 15, -67);
      ctx.stroke();
    }

    const armY = -50;
    if (z.aiState === 'windup' || z.aiState === 'slam_windup') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, armY);
      ctx.lineTo(-26, armY - 4);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(-30, armY - 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (z.aiState === 'punch') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(6, armY);
      ctx.lineTo(44, armY - 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(48, armY - 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, armY - 2);
      ctx.lineTo(34, armY - 4 + Math.sin(z.walkPhase) * 3);
      ctx.moveTo(-4, armY + 4);
      ctx.lineTo(28, armY + 6 + Math.cos(z.walkPhase) * 3);
      ctx.stroke();
      ctx.fillStyle = skinFill;
      ctx.beginPath();
      ctx.arc(36, armY - 4 + Math.sin(z.walkPhase) * 3, 5.5, 0, Math.PI * 2);
      ctx.arc(30, armY + 6 + Math.cos(z.walkPhase) * 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    if (z.aiState === 'windup' || z.aiState === 'slam_windup') {
      const bx = z.x;
      const by = z.y - spec.height - 28;
      ctx.save();
      ctx.fillStyle = '#fff3bf';
      ctx.strokeStyle = '#f08c00';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, z.aiState === 'slam_windup' ? 20 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d9480f';
      ctx.font = `900 ${z.aiState === 'slam_windup' ? 24 : 22}px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', bx, by + 1);
      ctx.restore();
    }

    if (z.aiState === 'stunned') {
      const oy = z.y - spec.height - (z.hp < z.maxHp ? 26 : 14);
      for (let s = 0; s < 3; s++) {
        const ang = time * 6.5 + (s * Math.PI * 2) / 3;
        this.drawStarShape(ctx, z.x + Math.cos(ang) * 22, oy + Math.sin(ang) * 6, 7, 3.2, '#ffd166', INK, 1.4);
      }
    }

    if (z.hp < z.maxHp || z.variant === 'boss') {
      const bw = z.variant === 'boss' ? 88 : 42 * scale;
      const bh = z.variant === 'boss' ? 9 : 6;
      const bx = z.x - bw * 0.5;
      const by = z.y - spec.height - 12;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = z.variant === 'boss' ? '#ff8cc6' : '#69db7c';
      ctx.fillRect(bx + 1, by + 1, Math.max(0, (bw - 2) * (z.hp / z.maxHp)), bh - 2);
      ctx.strokeRect(bx, by, bw, bh);
    }
  }

  private drawHatShape(ctx: CanvasRenderingContext2D, variant: ZombieState['variant'], color: string): void {
    ctx.fillStyle = color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    if (variant === 'chunky') {
      ctx.beginPath();
      ctx.ellipse(0, -92, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -94, 15, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (variant === 'boss') {
      ctx.beginPath();
      ctx.moveTo(-18, -92);
      ctx.lineTo(-14, -124);
      ctx.lineTo(-4, -106);
      ctx.lineTo(0, -130);
      ctx.lineTo(6, -106);
      ctx.lineTo(16, -124);
      ctx.lineTo(18, -92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-14, -92);
      ctx.lineTo(0, -118);
      ctx.lineTo(14, -92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.arc(0, -118, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawFlyingHat(ctx: CanvasRenderingContext2D, hat: FlyingHatState): void {
    const alpha = Math.max(0, 1 - hat.age / hat.lifespan);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(hat.x, hat.y);
    ctx.rotate(hat.rotation);
    ctx.translate(0, 102);
    this.drawHatShape(ctx, hat.variant, hat.color);
    ctx.restore();
  }

  private drawProjectile(ctx: CanvasRenderingContext2D, proj: GameState['projectiles'][number]): void {
    ctx.save();
    ctx.translate(proj.x, proj.y);

    if (proj.weapon === 'boomerang') {
      ctx.rotate(proj.rotation);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 10, 18, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#ff8cc6';
      ctx.lineWidth = 6.5;
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (proj.weapon === 'confetti') {
      ctx.rotate(proj.rotation);
      this.drawStarShape(ctx, 0, 0, 9, 4, proj.color, INK, 1.5);
      ctx.restore();
      return;
    }

    if (proj.weapon === 'pet') {
      this.drawStarShape(ctx, 0, 0, proj.damage > 18 ? 10 : 8, 4.2, proj.color, '#fff9db', 1.6);
      ctx.restore();
      return;
    }

    ctx.scale(proj.vx >= 0 ? 1 : -1, 1);
    if (proj.weapon === 'rifle') {
      ctx.fillStyle = '#9775fa';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-24, -6, 44, 12, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#72efdd';
      ctx.beginPath();
      ctx.roundRect(-16, -2.5, 32, 5, 3);
      ctx.fill();
      this.drawStarShape(ctx, 20, 0, 8, 3.5, '#ffe066', INK, 1.4);
    } else {
      ctx.fillStyle = '#63e6be';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff9db';
      ctx.beginPath();
      ctx.arc(4, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawStarRainDrop(ctx: CanvasRenderingContext2D, d: StarRainDropState, time: number): void {
    if (d.delay > 0) return;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(time * 8 + d.id);
    this.drawStarShape(ctx, 0, 0, d.size, d.size * 0.45, d.color, INK, 2.2);
    ctx.restore();
  }

  private drawPickupBubble(ctx: CanvasRenderingContext2D, b: HealthBubbleState, time: number): void {
    const remaining = b.lifespan - b.age;
    const warnFade = !b.falling && remaining < BUBBLE_CFG.warnTime ? 0.55 + Math.sin(time * 18) * 0.35 : 1;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.globalAlpha = Math.max(0.25, warnFade);

    // Cute pastel ribbon parachute while floating down from the sky!
    if (b.falling) {
      ctx.strokeStyle = 'rgba(47, 41, 61, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-20, -28);
      ctx.lineTo(-9, -16);
      ctx.moveTo(20, -28);
      ctx.lineTo(9, -16);
      ctx.moveTo(0, -28);
      ctx.lineTo(0, -21);
      ctx.stroke();

      ctx.fillStyle = b.kind === 'pet_super' ? '#ffe066' : '#ffc9e0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -26, 22, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const rimColor =
      b.kind === 'health'
        ? '#38d9a9'
        : b.kind === 'magnet'
          ? '#22b8cf'
          : b.kind === 'turbo'
            ? '#fcc419'
            : b.kind === 'pet_super'
              ? '#f59f00'
              : b.kind === 'pet_heal'
                ? '#f783ac'
                : '#9775fa';

    const grad = ctx.createRadialGradient(-7, -8, 3, 0, 0, 24);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.65, 'rgba(205, 245, 255, 0.65)');
    grad.addColorStop(1, b.kind === 'health' ? 'rgba(255, 181, 217, 0.85)' : `${rimColor}99`);

    ctx.fillStyle = grad;
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (b.kind === 'health') {
      this.drawHeart(ctx, 0, 2, 10, '#ff87b2', INK, 1.8);
    } else if (b.kind === 'pet_super') {
      // Golden paw print icon!
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 4, 7.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const toes = [
        [-7, -4],
        [-2.5, -8],
        [2.5, -8],
        [7, -4],
      ];
      for (const [tx, ty] of toes) {
        ctx.beginPath();
        ctx.arc(tx, ty, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (b.kind === 'pet_heal') {
      // Cute pastel biscuit treat with tiny heart!
      ctx.fillStyle = '#ffe8cc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-11, -5, 22, 10, 5);
      ctx.fill();
      ctx.stroke();
      this.drawHeart(ctx, 0, 1, 5.5, '#ff8cc6', INK, 1.2);
    } else if (b.kind === 'magnet') {
      ctx.strokeStyle = '#e64980';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 8, Math.PI, 0, true);
      ctx.moveTo(-8, 0);
      ctx.lineTo(-8, -7);
      ctx.moveTo(8, 0);
      ctx.lineTo(8, -7);
      ctx.stroke();
    } else if (b.kind === 'turbo') {
      this.drawStarShape(ctx, 0, 0, 11, 4.5, '#ffd43b', INK, 1.6);
    } else {
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-2, -6, 4, 15);
      ctx.fillRect(-9, -11, 18, 8);
      ctx.strokeRect(-9, -11, 18, 8);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(-9, -9, 5, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSparkleBlastRing(ctx: CanvasRenderingContext2D, p: PlayerState): void {
    const progress = 1 - p.sparkleBlastFlash / 0.55;
    const radius = 36 + progress * 220;
    ctx.save();
    ctx.translate(p.x, p.y - 48);
    ctx.globalAlpha = Math.max(0, 1 - progress);
    const colors = ['#ff8cc6', '#ffd166', '#72efdd', '#9d7fe8'];
    for (let i = 0; i < colors.length; i++) {
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 10 - i * 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(6, radius - i * 14), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPageFlip(ctx: CanvasRenderingContext2D, ratio: number, sky: SkyTheme): void {
    const progress = 1 - Math.max(0, Math.min(1, ratio));
    const edgeX = ARENA.width * (1 - progress);
    ctx.save();
    ctx.fillStyle = 'rgba(47, 41, 61, 0.14)';
    ctx.fillRect(edgeX - 18, 0, 26, ARENA.height);
    ctx.fillStyle = sky.paper;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(edgeX, 0, ARENA.width - edgeX, ARENA.height);
    ctx.beginPath();
    ctx.moveTo(edgeX, 0);
    ctx.lineTo(edgeX, ARENA.height);
    ctx.stroke();
    ctx.restore();
  }

  private drawParticle(ctx: CanvasRenderingContext2D, pt: ParticleState): void {
    const t = pt.age / pt.lifespan;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);

    if (pt.kind === 'poof') {
      const r = pt.size * (0.7 + t * 0.8);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = 'rgba(47,41,61,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (pt.kind === 'confetti') {
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = 'rgba(47,41,61,0.45)';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.3, pt.size, pt.size * 0.6);
      ctx.strokeRect(-pt.size * 0.5, -pt.size * 0.3, pt.size, pt.size * 0.6);
    } else if (pt.kind === 'star' || pt.kind === 'sparkle') {
      this.drawStarShape(ctx, 0, 0, pt.size, pt.size * 0.42, pt.color, 'rgba(47,41,61,0.55)', 1.2);
    } else if (pt.kind === 'bubble_ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 4 * (1 - t);
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (0.3 + t * 0.85), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCallout(ctx: CanvasRenderingContext2D, c: CalloutState): void {
    const t = c.age / c.lifespan;
    const alpha = t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);

    if (c.style === 'speech') {
      ctx.font = `900 22px ${FONT_STACK}`;
      const metrics = ctx.measureText(c.text);
      const w = metrics.width + 28;
      const h = 38;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 18);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, h * 0.5 - 2);
      ctx.lineTo(0, h * 0.5 + 10);
      ctx.lineTo(8, h * 0.5 - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, 0, 1);
    } else {
      ctx.font = `900 ${c.style === 'score' ? 26 : 24}px ${FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffffff';
      ctx.strokeText(c.text, 0, 0);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
    }
    ctx.restore();
  }

  private drawPet(
    ctx: CanvasRenderingContext2D,
    pet: PetState,
    kind: PetKind,
    time: number,
    isSuper: boolean,
  ): void {
    const bob = Math.sin(pet.bobPhase) * 3;
    ctx.save();
    ctx.translate(pet.x, pet.y + bob);
    if (isSuper) {
      const pulse = 1 + Math.sin(time * 10) * 0.08;
      ctx.fillStyle = 'rgba(255, 224, 102, 0.45)';
      ctx.strokeStyle = '#fab005';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.scale(1.42 * pet.facing, 1.42);
    } else {
      ctx.scale(pet.facing, 1);
    }

    // Subtle pastel halo behind floating pet
    ctx.fillStyle = 'rgba(255, 240, 246, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();

    const tailWag = Math.sin(time * 10) * 0.25;
    if (kind === 'unicorn') {
      // Rainbow tail
      ctx.save();
      ctx.translate(-14, 2);
      ctx.rotate(tailWag);
      ctx.strokeStyle = '#ff8cc6';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-12, -4, -14, 6);
      ctx.stroke();
      ctx.strokeStyle = '#72efdd';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      // Tiny wing tuft
      ctx.fillStyle = '#e5dbff';
      ctx.strokeStyle = '#9775fa';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-4, -2, 8, 5, -0.5 + Math.sin(time * 12) * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head/body
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden horn!
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(4, -9);
      ctx.lineTo(13, -24);
      ctx.lineTo(10, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pastel mane dots
      ctx.fillStyle = '#ff8cc6';
      ctx.beginPath();
      ctx.arc(-5, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#72efdd';
      ctx.beginPath();
      ctx.arc(-10, -6, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'puppy') {
      // Wagging tail
      ctx.save();
      ctx.translate(-14, 0);
      ctx.rotate(-0.6 + tailWag);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-8, -8);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffe8cc';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute floppy ear
      ctx.fillStyle = '#e8a87c';
      ctx.beginPath();
      ctx.ellipse(-6, -2, 6, 10, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny happy nose & tongue
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(14, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8cc6';
      ctx.beginPath();
      ctx.arc(11, 7, 2.6, 0, Math.PI);
      ctx.fill();
    } else {
      // Kitty tail
      ctx.save();
      ctx.translate(-13, 3);
      ctx.rotate(tailWag);
      ctx.strokeStyle = '#ff8cc6';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-12, -10, -8, -16);
      ctx.stroke();
      ctx.restore();

      // Pointy ears
      ctx.fillStyle = '#ffe3ec';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, -7);
      ctx.lineTo(-10, -19);
      ctx.lineTo(-2, -10);
      ctx.closePath();
      ctx.moveTo(2, -10);
      ctx.lineTo(10, -19);
      ctx.lineTo(12, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 2, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny whiskers
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, 2);
      ctx.lineTo(18, 0);
      ctx.moveTo(10, 5);
      ctx.lineTo(18, 6);
      ctx.stroke();
    }

    // Sweet eyes
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(5, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(11, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5.7, -2.7, 0.8, 0, Math.PI * 2);
    ctx.arc(11.7, -2.7, 0.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawStarShape(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    outerR: number,
    innerR: number,
    fill: string,
    stroke: string,
    lineWidth: number,
  ): void {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  private drawHeart(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    fill: string,
    stroke: string,
    lineWidth: number,
  ): void {
    ctx.save();
    ctx.translate(cx, cy - size * 0.15);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.65);
    ctx.bezierCurveTo(-size * 1.1, size * 0.1, -size * 1.1, -size * 0.85, 0, -size * 0.25);
    ctx.bezierCurveTo(size * 1.1, -size * 0.85, size * 1.1, size * 0.1, 0, size * 0.65);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();
  }
}
