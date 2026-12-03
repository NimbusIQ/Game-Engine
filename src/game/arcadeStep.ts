import { Enemy, EnemyType, GameModConfig, Particle, Player, PowerUp, Projectile } from '../types/game';

export interface ArcadeStepInput {
  player: Player;
  enemies: Enemy[];
  projectiles: Projectile[];
  powerups: PowerUp[];
  particles: Particle[];
  keys: Record<string, boolean>;
  counters: {
    spawn: number;
    shoot: number;
    shake: number;
    frameCount: number;
  };
  score: number;
  wave: number;
  nextBossScore: number;
  difficulty: 'easy' | 'normal' | 'hard' | 'illuminati';
  isChronosActive: boolean;
  isIlluminatiMode: boolean;
  activeConfig: GameModConfig;
  canvasWidth: number;
  canvasHeight: number;
  rng?: () => number;
}

export interface ArcadeStepOutput {
  enemies: Enemy[];
  projectiles: Projectile[];
  powerups: PowerUp[];
  particles: Particle[];
  scoreDelta: number;
  waveDelta: number;
  bossesDefeatedDelta: number;
  nextBossScore: number;
  bossSpawnedHp: { current: number; max: number } | null;
  bossActiveHp: { current: number; max: number } | null;
  gameOver: boolean;
  defeatedEnemies: Enemy[];
  collectedPowerups: PowerUp[];
  shieldDeflected: boolean;
  playerFired: boolean;
  enemyHitCount: number;
}

const BASE_FRICTION = 0.95;
const SHOOT_COOLDOWN = 14;

/**
 * Pure frame step for Arcade Flight that avoids array-mutation-during-iteration bugs,
 * culls off-screen powerups, guards multi-hit boss spawns cleanly, and supports deterministic testing.
 */
export function stepArcadeFrame(input: ArcadeStepInput): ArcadeStepOutput {
  const rand = input.rng ?? Math.random;
  const {
    player,
    keys,
    counters,
    score,
    wave,
    difficulty,
    isChronosActive,
    isIlluminatiMode,
    activeConfig,
    canvasWidth,
    canvasHeight,
  } = input;

  let nextBossScore = input.nextBossScore;
  const enemies = [...input.enemies];
  const projectiles = [...input.projectiles];
  const powerups = [...input.powerups];
  const particles = [...input.particles];

  counters.frameCount++;

  const diffMultiplier =
    difficulty === 'easy'
      ? 0.75
      : difficulty === 'hard'
      ? 1.4
      : difficulty === 'illuminati'
      ? 1.6
      : 1.0;

  const timeDilation = isChronosActive && player.chronosEnergy > 0 ? 0.45 : 1.0;

  if (isChronosActive && player.chronosEnergy > 0) {
    player.chronosEnergy = Math.max(0, player.chronosEnergy - 0.4);
  } else if (player.chronosEnergy < 100) {
    player.chronosEnergy = Math.min(100, player.chronosEnergy + 0.15);
  }

  // 1. Player Movement
  const speed = (activeConfig.playerSpeed || 0.65) * 1.1;
  if (keys['ArrowUp'] || keys['w']) player.velocity.y -= speed;
  if (keys['ArrowDown'] || keys['s']) player.velocity.y += speed;
  if (keys['ArrowLeft'] || keys['a']) player.velocity.x -= speed;
  if (keys['ArrowRight'] || keys['d']) player.velocity.x += speed;

  player.velocity.x *= BASE_FRICTION;
  player.velocity.y *= BASE_FRICTION;
  player.x = Math.max(player.radius, Math.min(canvasWidth - player.radius, player.x + player.velocity.x));
  player.y = Math.max(player.radius, Math.min(canvasHeight - player.radius, player.y + player.velocity.y));

  if (player.powerups.shield > 0) player.powerups.shield--;
  if (player.powerups.rapid > 0) player.powerups.rapid--;
  if (player.powerups.chronos > 0) player.powerups.chronos--;

  // 2. Player Shooting
  let playerFired = false;
  const effectiveCooldown = player.powerups.rapid > 0 ? SHOOT_COOLDOWN / 3 : SHOOT_COOLDOWN;
  if (keys[' '] || keys['f']) {
    if (counters.shoot <= 0) {
      const bulletSpeed = activeConfig.bulletSpeed || 10;
      if (player.powerups.rapid > 0) {
        projectiles.push(
          {
            x: player.x - 7,
            y: player.y - 10,
            radius: 3.5,
            color: '#38BDF8',
            vx: -0.5,
            vy: -bulletSpeed,
            fromPlayer: true,
            damage: 1,
          },
          {
            x: player.x + 7,
            y: player.y - 10,
            radius: 3.5,
            color: '#38BDF8',
            vx: 0.5,
            vy: -bulletSpeed,
            fromPlayer: true,
            damage: 1,
          }
        );
        player.accuracyStats.shotsFired += 2;
      } else {
        projectiles.push({
          x: player.x,
          y: player.y - 12,
          radius: 4,
          color: activeConfig.palette.accent || '#FACC15',
          vx: 0,
          vy: -bulletSpeed,
          fromPlayer: true,
          damage: 1,
        });
        player.accuracyStats.shotsFired++;
      }
      counters.shoot = effectiveCooldown;
      playerFired = true;
    }
  }
  if (counters.shoot > 0) counters.shoot--;

  // 3. Enemy & Boss Spawning (threshold-based so high-scoring hits never skip bosses)
  counters.spawn++;
  const baseSpawnRate = Math.max(
    20,
    (activeConfig.enemySpawnRate || 45) / diffMultiplier - Math.floor(score / 40)
  );
  const hasBoss = enemies.some((e) => e.type === 'boss_overlord');
  let bossSpawnedHp: { current: number; max: number } | null = null;

  if (score >= nextBossScore && !hasBoss) {
    const bossHp = 35 + wave * 10;
    enemies.push({
      type: 'boss_overlord',
      x: canvasWidth / 2,
      y: -50,
      radius: 36,
      color: '#A855F7',
      vx: 1.2,
      vy: 0.8,
      hp: bossHp,
      maxHp: bossHp,
      shootCooldown: 40,
      phase: 1,
    });
    bossSpawnedHp = { current: bossHp, max: bossHp };
    nextBossScore = score + 90;
    counters.shake = 12;
  } else if (counters.spawn > baseSpawnRate) {
    const allowedArchetypes = activeConfig.enemyArchetypes?.length
      ? activeConfig.enemyArchetypes
      : (['scout', 'tank', 'illuminati_eye', 'nimbus_aerovane'] as EnemyType[]);

    let chosenType: EnemyType = allowedArchetypes[Math.floor(rand() * allowedArchetypes.length)];
    if (isIlluminatiMode && rand() < 0.4) {
      chosenType = 'illuminati_eye';
    }
    const x = 40 + rand() * (canvasWidth - 80);

    if (chosenType === 'scout') {
      enemies.push({
        type: 'scout',
        x,
        y: -15,
        radius: 12,
        color: '#00E5FF',
        vx: (rand() - 0.5) * 4,
        vy: (2.5 + rand() * 2) * diffMultiplier,
        hp: 1,
        maxHp: 1,
      });
    } else if (chosenType === 'tank') {
      enemies.push({
        type: 'tank',
        x,
        y: -25,
        radius: 22,
        color: '#EF4444',
        vx: (rand() - 0.5) * 1.5,
        vy: (0.8 + rand() * 1.2) * diffMultiplier,
        hp: 4,
        maxHp: 4,
      });
    } else if (chosenType === 'illuminati_eye') {
      enemies.push({
        type: 'illuminati_eye',
        x,
        y: -20,
        radius: 18,
        color: '#FACC15',
        vx: (rand() - 0.5) * 2,
        vy: (1.2 + rand() * 1.5) * diffMultiplier,
        hp: 3,
        maxHp: 3,
        shootCooldown: 70,
        angle: 0,
      });
    } else {
      enemies.push({
        type: 'nimbus_aerovane',
        x,
        y: -15,
        radius: 15,
        color: '#38BDF8',
        vx: rand() > 0.5 ? 2.5 : -2.5,
        vy: 2.2 * diffMultiplier,
        hp: 2,
        maxHp: 2,
        angle: 0,
      });
    }
    counters.spawn = 0;
  }

  // Powerup Spawns
  if (rand() < 0.007) {
    const types: PowerUp['type'][] = ['shield', 'rapid', 'chronos', 'nimbus_overdrive'];
    if (isIlluminatiMode) types.push('illuminati_relic');
    const type = types[Math.floor(rand() * types.length)];
    const colors: Record<PowerUp['type'], string> = {
      shield: '#3B82F6',
      rapid: '#10B981',
      chronos: '#A855F7',
      nimbus_overdrive: '#0284C7',
      illuminati_relic: '#FACC15',
    };
    powerups.push({
      x: 30 + rand() * (canvasWidth - 60),
      y: -15,
      radius: 11,
      color: colors[type],
      type,
      vx: (rand() - 0.5) * 1.5,
      vy: 1.8,
    });
  }

  // 4. Update Projectiles safely
  let gameOver = false;
  let shieldDeflected = false;
  const deadProjectiles = new Set<number>();

  for (let pi = 0; pi < projectiles.length; pi++) {
    const p = projectiles[pi];
    const mult = p.fromPlayer ? 1.0 : timeDilation;
    p.x += p.vx * mult;
    p.y += p.vy * mult;

    if (!p.fromPlayer && !gameOver) {
      const dist = Math.hypot(p.x - player.x, p.y - player.y);
      if (dist < p.radius + player.radius) {
        if (player.powerups.shield > 0) {
          player.powerups.shield = Math.max(0, player.powerups.shield - 120);
          p.fromPlayer = true;
          p.vy = -Math.abs(p.vy) * 1.2;
          p.color = '#38BDF8';
          shieldDeflected = true;
        } else {
          gameOver = true;
          deadProjectiles.add(pi);
        }
      }
    }
  }

  // 5. Update Enemies + Projectile-to-Enemy Collisions without splicing mid-loop
  const deadEnemies = new Set<number>();
  const defeatedEnemies: Enemy[] = [];
  const spawnedProjectiles: Projectile[] = [];
  let scoreDelta = 0;
  let waveDelta = 0;
  let bossesDefeatedDelta = 0;
  let enemyHitCount = 0;
  let bossActiveHp: { current: number; max: number } | null = null;

  for (let ei = 0; ei < enemies.length; ei++) {
    const enemy = enemies[ei];
    if (enemy.type === 'boss_overlord') {
      enemy.x += enemy.vx * timeDilation;
      if (enemy.y < 90) enemy.y += enemy.vy * timeDilation;
      if (enemy.x < 100 || enemy.x > canvasWidth - 100) enemy.vx *= -1;
      if (enemy.shootCooldown !== undefined) {
        enemy.shootCooldown--;
        if (enemy.shootCooldown <= 0) {
          for (let angle = -0.5; angle <= 0.5; angle += 0.25) {
            spawnedProjectiles.push({
              x: enemy.x,
              y: enemy.y + enemy.radius,
              radius: 5,
              color: '#EC4899',
              vx: Math.sin(angle) * 4,
              vy: Math.cos(angle) * 4,
              fromPlayer: false,
              damage: 1,
            });
          }
          enemy.shootCooldown = 65;
        }
      }
    } else if (enemy.type === 'nimbus_aerovane') {
      enemy.angle = (enemy.angle || 0) + 0.05 * timeDilation;
      enemy.x += Math.sin(enemy.angle) * 3 * timeDilation;
      enemy.y += enemy.vy * timeDilation;
    } else if (enemy.type === 'illuminati_eye') {
      enemy.angle = (enemy.angle || 0) + 0.04 * timeDilation;
      enemy.x += enemy.vx * timeDilation;
      enemy.y += enemy.vy * timeDilation;
      if (enemy.x < 30 || enemy.x > canvasWidth - 30) enemy.vx *= -1;
      if (enemy.shootCooldown !== undefined) {
        enemy.shootCooldown--;
        if (enemy.shootCooldown <= 0) {
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const dist = Math.hypot(dx, dy) || 1;
          spawnedProjectiles.push({
            x: enemy.x,
            y: enemy.y + 10,
            radius: 4.5,
            color: '#FACC15',
            vx: (dx / dist) * 3.5,
            vy: (dy / dist) * 3.5,
            fromPlayer: false,
            damage: 1,
            isIlluminatiBeam: true,
          });
          enemy.shootCooldown = 90;
        }
      }
    } else {
      enemy.x += enemy.vx * timeDilation;
      enemy.y += enemy.vy * timeDilation;
      if (enemy.x < 20 || enemy.x > canvasWidth - 20) enemy.vx *= -1;
    }

    // Check hits against this enemy
    for (let pi = 0; pi < projectiles.length; pi++) {
      if (deadProjectiles.has(pi) || deadEnemies.has(ei)) continue;
      const p = projectiles[pi];
      if (!p.fromPlayer) continue;
      const dist = Math.hypot(p.x - enemy.x, p.y - enemy.y);
      if (dist < p.radius + enemy.radius) {
        enemy.hp -= p.damage;
        player.accuracyStats.hits++;
        enemyHitCount++;
        deadProjectiles.add(pi);

        if (enemy.hp <= 0) {
          deadEnemies.add(ei);
          defeatedEnemies.push(enemy);
          const pointsBase =
            enemy.type === 'boss_overlord'
              ? 100
              : enemy.type === 'illuminati_eye'
              ? 25
              : enemy.type === 'tank'
              ? 15
              : enemy.type === 'nimbus_aerovane'
              ? 20
              : 10;
          scoreDelta += Math.round(pointsBase * (isIlluminatiMode ? 3.33 : 1.0));
          if (enemy.type === 'boss_overlord') {
            bossesDefeatedDelta++;
            waveDelta++;
          } else if (enemy.type === 'tank') {
            spawnedProjectiles.push(
              { x: enemy.x - 8, y: enemy.y, radius: 3, color: '#F87171', vx: -2, vy: 1, fromPlayer: false, damage: 1 },
              { x: enemy.x + 8, y: enemy.y, radius: 3, color: '#F87171', vx: 2, vy: 1, fromPlayer: false, damage: 1 }
            );
          }
        }
      }
    }

    if (!deadEnemies.has(ei) && enemy.type === 'boss_overlord') {
      bossActiveHp = { current: enemy.hp, max: enemy.maxHp };
    }

    // Player collision with live enemy
    if (!deadEnemies.has(ei) && !gameOver) {
      const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
      if (distToPlayer < player.radius + enemy.radius) {
        if (player.powerups.shield > 0) {
          player.powerups.shield = 0;
          counters.shake = 10;
          shieldDeflected = true;
          if (enemy.type !== 'boss_overlord') {
            deadEnemies.add(ei);
          }
        } else {
          gameOver = true;
        }
      }
    }
  }

  const nextProjectiles = [...projectiles.filter((_, i) => !deadProjectiles.has(i)), ...spawnedProjectiles].filter(
    (p) => p.y > -20 && p.y < canvasHeight + 20 && p.x > -20 && p.x < canvasWidth + 20
  );

  const nextEnemies = enemies.filter(
    (e, idx) => !deadEnemies.has(idx) && e.y < canvasHeight + 60
  );

  // 6. Update Powerups safely AND cull off-screen powerups
  const collectedPowerups: PowerUp[] = [];
  const nextPowerups: PowerUp[] = [];
  for (const pw of powerups) {
    pw.x += pw.vx * timeDilation;
    pw.y += pw.vy * timeDilation;

    const dist = Math.hypot(player.x - pw.x, player.y - pw.y);
    if (dist < player.radius + pw.radius) {
      if (pw.type === 'shield') {
        player.powerups.shield = 550;
      } else if (pw.type === 'rapid') {
        player.powerups.rapid = 450;
      } else if (pw.type === 'chronos') {
        player.chronosEnergy = 100;
        player.powerups.chronos = 300;
      } else if (pw.type === 'nimbus_overdrive') {
        player.powerups.rapid = 300;
        player.powerups.shield = 300;
      } else if (pw.type === 'illuminati_relic') {
        scoreDelta += 33;
      }
      collectedPowerups.push(pw);
      continue;
    }

    if (pw.y < canvasHeight + 40) {
      nextPowerups.push(pw);
    }
  }

  // 7. Update Particles
  for (const p of particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.025;
    p.opacity = Math.max(0, p.life);
  }
  const nextParticles = particles.filter((p) => p.life > 0);

  if (counters.shake > 0) counters.shake--;

  return {
    enemies: nextEnemies,
    projectiles: nextProjectiles,
    powerups: nextPowerups,
    particles: nextParticles,
    scoreDelta,
    waveDelta,
    bossesDefeatedDelta,
    nextBossScore,
    bossSpawnedHp,
    bossActiveHp,
    gameOver,
    defeatedEnemies,
    collectedPowerups,
    shieldDeflected,
    playerFired,
    enemyHitCount,
  };
}
