import React, { useEffect, useRef, useState, useCallback } from 'react';
import { 
  Play, RotateCcw, Trophy, Target, Zap,
  Volume2, VolumeX, Eye, Network, Bot, Sparkles,
  Upload, Compass, Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

import { 
  Player, Enemy, Projectile, PowerUp, Particle, 
  GameModConfig, HighScoreRecord 
} from './types/game';
import { soundFx } from './services/audioSynth';
import { geminiGameService } from './services/geminiService';
import { mcpService } from './services/mcpHandshakeService';
import { driveStorageService, DEFAULT_PRESET_MODS } from './services/driveStorageService';
import { stepArcadeFrame } from './game/arcadeStep';
import { createInitialState } from './game/engine';
import { WorldState } from './game/types';
import { createInitialLastHumanState } from './game/lastHuman/engine';
import { LastHumanState } from './game/lastHuman/types';
import { GameSimulationId } from './services/gameSimulatorService';

import { McpPanel } from './components/McpPanel';
import { DriveVaultModal } from './components/DriveVaultModal';
import { IlluminatiDossierModal } from './components/IlluminatiDossierModal';
import { AiDirectorPanel } from './components/AiDirectorPanel';
import { LeaderboardModal } from './components/LeaderboardModal';
import { NimbusStudioModal } from './components/NimbusStudioModal';
import { StudioSimulatorModal } from './components/StudioSimulatorModal';
import { IlluminatiEvidenceGame, EvidenceSubView } from './components/evidenceGame/IlluminatiEvidenceGame';
import { SovereignEarthGame } from './components/sovereignEarth/SovereignEarthGame';
import { LastHumanGame } from './components/lastHuman/LastHumanGame';
import { TeslaEcosystemEngine } from './components/teslaEcosystem/TeslaEcosystemEngine';
import { BabelExpeditionGame } from './components/babelExpedition/BabelExpeditionGame';
import { MatchReplayViewer } from './components/matchReplay/MatchReplayViewer';

const CANVAS_WIDTH = 900;
const CANVAS_HEIGHT = 560;

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game Lifecycle State
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [bossesDefeated, setBossesDefeated] = useState(0);
  const [difficulty, setDifficulty] = useState<'easy' | 'normal' | 'hard' | 'illuminati'>('normal');
  const [activePowerups, setActivePowerups] = useState<string[]>([]);
  const [chronosEnergy, setChronosEnergy] = useState(100);
  const [isChronosActive, setIsChronosActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isIlluminatiMode, setIsIlluminatiMode] = useState(false);
  const [activeBossHp, setActiveBossHp] = useState<{ current: number; max: number } | null>(null);

  // Active Mod & Build Config
  const [activeConfig, setActiveConfig] = useState<GameModConfig>(DEFAULT_PRESET_MODS[0]);
  const [engineMode, setEngineMode] = useState<
    'sovereign_earth' | 'last_human' | 'evidence_game' | 'babel_expedition' | 'match_replay' | 'tesla_ecosystem' | 'arcade_flight'
  >('sovereign_earth');
  // Lifted Sovereign Earth & Last Human states so progress persists across Game Studio tabs
  const [sovereignWorldState, setSovereignWorldState] = useState<WorldState>(() =>
    createInitialState(4242, 'standard')
  );
  const [lastHumanState, setLastHumanState] = useState<LastHumanState>(() =>
    createInitialLastHumanState(4242, 'standard', 'archivist')
  );
  const [evidenceBridgeTarget, setEvidenceBridgeTarget] = useState<{
    subView?: EvidenceSubView;
    recordId?: string;
  }>({});
  const [queuedTruthLayerRecordId, setQueuedTruthLayerRecordId] = useState<string | null>(null);

  // AI & Director Telemetry
  const [activeDirective, setActiveDirective] = useState<{ title: string; directive: string; color: string } | undefined>(undefined);
  const [lastRunStats, setLastRunStats] = useState<{
    score: number;
    difficulty: string;
    bossesDefeated: number;
    accuracy: number;
    nimbusPoints: number;
  } | null>(null);

  // High Scores
  const [leaderboard, setLeaderboard] = useState<HighScoreRecord[]>([]);

  // Modals
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [isIlluminatiModalOpen, setIsIlluminatiModalOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isNimbusModalOpen, setIsNimbusModalOpen] = useState(false);
  const [isSimulatorModalOpen, setIsSimulatorModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'director' | 'mcp'>('director');

  // Ref-based Game State
  const playerRef = useRef<Player>({
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT - 80,
    radius: 14,
    color: '#38BDF8',
    velocity: { x: 0, y: 0 },
    powerups: { shield: 0, rapid: 0, chronos: 0 },
    chronosEnergy: 100,
    accuracyStats: { shotsFired: 0, hits: 0 },
  });

  const enemiesRef = useRef<Enemy[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const powerupsRef = useRef<PowerUp[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const rafRef = useRef<number>(0);
  const countersRef = useRef({ spawn: 0, shoot: 0, shake: 0, frameCount: 0, nextBossScore: 90 });

  // Load high scores on mount
  useEffect(() => {
    const list = driveStorageService.getHighScores();
    setLeaderboard(list);
    if (list.length > 0) {
      setHighScore(list[0].score);
    }
  }, []);

  // Sync mute state
  useEffect(() => {
    soundFx.setMuted(isMuted);
  }, [isMuted]);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key] = true;
      if (e.key === 'Shift') {
        setIsChronosActive(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key] = false;
      if (e.key === 'Shift') {
        setIsChronosActive(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Periodic AI Director Event trigger
  useEffect(() => {
    if (gameState !== 'playing') return;
    const interval = setInterval(async () => {
      try {
        const event = await geminiGameService.getDynamicEvent(score, wave);
        setActiveDirective({
          title: event.title,
          directive: event.directive,
          color: event.color,
        });
      } catch {
        // Surface handled in AI Director panel; keep combat loop uninterrupted
      }
    }, 18000);
    return () => clearInterval(interval);
  }, [gameState, score, wave]);

  // Particle Explosions
  const createExplosion = (x: number, y: number, color: string, count = 12, shape: 'circle' | 'triangle' | 'spark' = 'circle') => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 6 + 1;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 2.5 + 1,
        color,
        life: 1.0,
        opacity: 1.0,
        shape,
      });
    }
  };

  // Reset Game
  const resetGame = () => {
    playerRef.current = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 80,
      radius: 14,
      color: activeConfig.palette.player || '#38BDF8',
      velocity: { x: 0, y: 0 },
      powerups: { shield: 0, rapid: 0, chronos: 0 },
      chronosEnergy: 100,
      accuracyStats: { shotsFired: 0, hits: 0 },
    };
    enemiesRef.current = [];
    projectilesRef.current = [];
    powerupsRef.current = [];
    particlesRef.current = [];
    countersRef.current = { spawn: 0, shoot: 0, shake: 0, frameCount: 0, nextBossScore: 90 };
    setScore(0);
    setWave(1);
    setBossesDefeated(0);
    setActiveBossHp(null);
    setGameState('playing');
    setActivePowerups([]);
    setChronosEnergy(100);
    soundFx.playPowerup();
  };

  // Mount a new game config
  const handleMountGameConfig = (config: GameModConfig) => {
    setActiveConfig(config);
    if (config.palette.player) {
      playerRef.current.color = config.palette.player;
    }
    soundFx.playPowerup();
    confetti({
      particleCount: 35,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  // Game Over
  const handleGameOver = useCallback(() => {
    setGameState('gameover');
    soundFx.playExplosion(true);
    createExplosion(playerRef.current.x, playerRef.current.y, playerRef.current.color, 35);
    countersRef.current.shake = 20;

    // Calculate final stats
    const shots = playerRef.current.accuracyStats.shotsFired;
    const hits = playerRef.current.accuracyStats.hits;
    const accuracy = shots > 0 ? Math.round((hits / shots) * 100) : 0;
    const currentPoints = mcpService.getState().nimbusPoints;

    setLastRunStats({
      score,
      difficulty,
      bossesDefeated,
      accuracy,
      nimbusPoints: currentPoints,
    });

    // Persist to Leaderboard
    if (score > 0) {
      driveStorageService.addScore({
        playerName: 'Pilot_' + Math.random().toString(36).substring(2, 6).toUpperCase(),
        score,
        difficulty,
        wave,
        bossesDefeated,
        nimbusPointsEarned: Math.round(score * 0.4),
        mcpVerified: true,
      });
      setLeaderboard(driveStorageService.getHighScores());
      if (score > highScore) setHighScore(score);
    }
  }, [score, difficulty, bossesDefeated, wave, highScore]);

  // Main Loop Update powered by pure stepArcadeFrame kernel
  const update = useCallback(() => {
    if (gameState !== 'playing') return;

    const player = playerRef.current;
    const prevChronos = Math.round(player.chronosEnergy);

    const out = stepArcadeFrame({
      player,
      enemies: enemiesRef.current,
      projectiles: projectilesRef.current,
      powerups: powerupsRef.current,
      particles: particlesRef.current,
      keys: keysRef.current,
      counters: countersRef.current,
      score,
      wave,
      nextBossScore: countersRef.current.nextBossScore,
      difficulty,
      isChronosActive,
      isIlluminatiMode,
      activeConfig,
      canvasWidth: CANVAS_WIDTH,
      canvasHeight: CANVAS_HEIGHT,
    });

    enemiesRef.current = out.enemies;
    projectilesRef.current = out.projectiles;
    powerupsRef.current = out.powerups;
    particlesRef.current = out.particles;
    countersRef.current.nextBossScore = out.nextBossScore;

    const roundedChronos = Math.round(player.chronosEnergy);
    if (roundedChronos !== prevChronos) {
      setChronosEnergy(roundedChronos);
    }
    if (isChronosActive && player.chronosEnergy > 0 && countersRef.current.frameCount % 120 === 0) {
      soundFx.playChronosWarp();
    }

    if (out.playerFired) {
      soundFx.playLaser(player.powerups.rapid > 0 ? 880 : 720);
    }
    if (out.bossSpawnedHp) {
      setActiveBossHp(out.bossSpawnedHp);
      soundFx.playBossAlarm();
    } else if (out.bossActiveHp) {
      setActiveBossHp(out.bossActiveHp);
    }
    if (out.shieldDeflected) {
      soundFx.playShieldDeflect();
      createExplosion(player.x, player.y, '#38BDF8', 12);
    }
    if (out.enemyHitCount > 0) {
      soundFx.playLaser(220);
    }

    for (const enemy of out.defeatedEnemies) {
      createExplosion(enemy.x, enemy.y, enemy.color, enemy.type === 'boss_overlord' ? 45 : 16);
      countersRef.current.shake = Math.max(
        countersRef.current.shake,
        enemy.type === 'boss_overlord' ? 15 : 6
      );
      soundFx.playExplosion(enemy.type === 'boss_overlord');

      if (enemy.type === 'boss_overlord') {
        setActiveBossHp(null);
        mcpService.addPoints(50, 'Overlord Boss Neutralized (MCP Confirmed)');
        confetti({
          particleCount: 70,
          spread: 80,
          origin: { y: 0.5 },
        });
      } else if (enemy.type === 'nimbus_aerovane') {
        mcpService.addPoints(10, 'Nimbus Aerovane Intercepted');
      } else {
        mcpService.addPoints(2, 'Atmospheric Debris Cleared');
      }
    }

    for (const pw of out.collectedPowerups) {
      if (pw.type === 'nimbus_overdrive') {
        mcpService.addPoints(25, 'Nimbus Overdrive Core Collected');
      } else if (pw.type === 'illuminati_relic') {
        soundFx.playIlluminatiRelic();
        mcpService.addPoints(33, 'Sacred 33rd Degree Illuminati Relic Decoded');
      }
      soundFx.playPowerup();
      createExplosion(pw.x, pw.y, pw.color, 15);
    }

    if (out.scoreDelta > 0) setScore((s) => s + out.scoreDelta);
    if (out.waveDelta > 0) setWave((w) => w + out.waveDelta);
    if (out.bossesDefeatedDelta > 0) setBossesDefeated((b) => b + out.bossesDefeatedDelta);

    const activeTags: string[] = [];
    if (player.powerups.shield > 0) activeTags.push('Shield Matrix');
    if (player.powerups.rapid > 0) activeTags.push('Rapid Cannons');
    if (isChronosActive) activeTags.push('Chronos Dilation (50%)');
    setActivePowerups(activeTags);

    if (out.gameOver) {
      handleGameOver();
    }
  }, [gameState, score, difficulty, wave, activeConfig, isChronosActive, isIlluminatiMode, handleGameOver]);

  // Canvas Draw
  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.save();

    // Screen Shake
    if (countersRef.current.shake > 0) {
      const sx = (Math.random() - 0.5) * countersRef.current.shake;
      const sy = (Math.random() - 0.5) * countersRef.current.shake;
      ctx.translate(sx, sy);
    }

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Dynamic Background grid
    const bgFill = isIlluminatiMode ? '#0B0814' : (activeConfig.palette.bg || '#040711');
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Chronos visual ripple distortion
    if (isChronosActive) {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.12)';
      ctx.lineWidth = 1;
      const time = Date.now() * 0.002;
      for (let r = 50; r < 500; r += 60) {
        ctx.beginPath();
        ctx.arc(playerRef.current.x, playerRef.current.y, r + Math.sin(time + r) * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Grid lines
    ctx.strokeStyle = isIlluminatiMode ? 'rgba(250, 204, 21, 0.05)' : 'rgba(255, 255, 255, 0.04)';
    for (let x = 0; x < CANVAS_WIDTH; x += 50) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_HEIGHT); ctx.stroke();
    }
    for (let y = 0; y < CANVAS_HEIGHT; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_WIDTH, y); ctx.stroke();
    }

    // Draw Particles
    particlesRef.current.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.opacity;
      ctx.fill();
      ctx.globalAlpha = 1.0;
    });

    // Draw Powerups
    powerupsRef.current.forEach(pw => {
      ctx.save();
      ctx.shadowColor = pw.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(pw.x, pw.y, pw.radius + Math.sin(Date.now() * 0.008) * 2, 0, Math.PI * 2);
      ctx.fillStyle = pw.color;
      ctx.fill();
      ctx.restore();
    });

    // Draw Projectiles
    projectilesRef.current.forEach(p => {
      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    });

    // Draw Enemies (With distinctive variance)
    enemiesRef.current.forEach(e => {
      ctx.save();
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 12;

      if (e.type === 'boss_overlord') {
        // Multi-ring Boss Dreadnought
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#6B21A8';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#D8B4FE';
        ctx.stroke();

        // Inner glowing core
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 0.5 + Math.sin(Date.now() * 0.01) * 3, 0, Math.PI * 2);
        ctx.fillStyle = '#EC4899';
        ctx.fill();
      } else if (e.type === 'illuminati_eye') {
        // Sacred Rotating Triangle with Eye
        ctx.translate(e.x, e.y);
        ctx.rotate(e.angle || 0);
        ctx.beginPath();
        ctx.moveTo(0, -e.radius);
        ctx.lineTo(e.radius * 0.86, e.radius * 0.6);
        ctx.lineTo(-e.radius * 0.86, e.radius * 0.6);
        ctx.closePath();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FACC15';
        ctx.stroke();

        // Eye in center
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.18, 0, Math.PI * 2);
        ctx.fillStyle = '#000000';
        ctx.fill();
      } else if (e.type === 'nimbus_aerovane') {
        // High-aerodynamic dart
        ctx.beginPath();
        ctx.moveTo(e.x, e.y + e.radius);
        ctx.lineTo(e.x - e.radius * 0.8, e.y - e.radius * 0.8);
        ctx.lineTo(e.x, e.y - e.radius * 0.4);
        ctx.lineTo(e.x + e.radius * 0.8, e.y - e.radius * 0.8);
        ctx.closePath();
        ctx.fillStyle = '#38BDF8';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (e.type === 'tank') {
        // Heavy armored square dreadnought
        ctx.beginPath();
        ctx.rect(e.x - e.radius, e.y - e.radius, e.radius * 2, e.radius * 2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#FCA5A5';
        ctx.stroke();

        // Health pips
        for (let h = 0; h < e.hp; h++) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(e.x - e.radius + 4 + h * 7, e.y - e.radius - 6, 5, 3);
        }
      } else {
        // Scout (Diamond)
        ctx.beginPath();
        ctx.moveTo(e.x, e.y - e.radius);
        ctx.lineTo(e.x + e.radius, e.y);
        ctx.lineTo(e.x, e.y + e.radius);
        ctx.lineTo(e.x - e.radius, e.y);
        ctx.closePath();
        ctx.fillStyle = e.color;
        ctx.fill();
      }

      ctx.restore();
    });

    // Draw Player
    const player = playerRef.current;
    if (gameState !== 'gameover') {
      ctx.save();
      // Shield Glow
      if (player.powerups.shield > 0) {
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.sin(Date.now() * 0.01) * 0.4 + 0.6})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Ship body
      ctx.shadowColor = player.color;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - player.radius);
      ctx.lineTo(player.x + player.radius * 0.85, player.y + player.radius * 0.85);
      ctx.lineTo(player.x, player.y + player.radius * 0.4);
      ctx.lineTo(player.x - player.radius * 0.85, player.y + player.radius * 0.85);
      ctx.closePath();
      ctx.fillStyle = player.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Engine thrust flame
      ctx.beginPath();
      ctx.moveTo(player.x - 4, player.y + player.radius * 0.5);
      ctx.lineTo(player.x + 4, player.y + player.radius * 0.5);
      ctx.lineTo(player.x, player.y + player.radius * 0.5 + 8 + Math.random() * 5);
      ctx.closePath();
      ctx.fillStyle = isChronosActive ? '#A855F7' : '#38BDF8';
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }, [gameState, isChronosActive, isIlluminatiMode, activeConfig]);

  // Request Animation Frame
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const loop = () => {
      update();
      draw(ctx);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [update, draw]);

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100 p-4 sm:p-6 lg:p-8 selection:bg-amber-400 selection:text-black">
      {/* Three-Zone Top Bar Contract */}
      <header className="max-w-7xl mx-auto mb-6 flex items-center justify-between gap-8 px-6 py-4 rounded-2xl bg-[#11141D] border border-amber-500/25">
        <button
          onClick={() => setEngineMode('sovereign_earth')}
          className="font-display text-lg font-bold tracking-wide text-amber-200 whitespace-nowrap shrink-0 text-left"
        >
          Game Studio
        </button>

        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-300">
          {[
            { id: 'sovereign_earth' as const, label: 'Sovereign Earth' },
            { id: 'last_human' as const, label: 'The Last Human' },
            { id: 'evidence_game' as const, label: 'Evidence Archives' },
            { id: 'babel_expedition' as const, label: 'Babel Expedition' },
            { id: 'match_replay' as const, label: 'Match Replay' },
            { id: 'tesla_ecosystem' as const, label: 'Tesla Eco-Sim' },
            { id: 'arcade_flight' as const, label: 'Arcade Flight' },
          ].map((link) => (
            <button
              key={link.id}
              onClick={() => {
                setEngineMode(link.id);
                soundFx.playPowerup();
              }}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                engineMode === link.id
                  ? 'text-amber-300 border-amber-400 font-semibold'
                  : 'text-slate-400 border-transparent hover:text-slate-100'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsSimulatorModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Simulate</span>
          </button>
          <button
            onClick={() => setIsNimbusModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            NIMBUS iQ AI
          </button>
          <button
            onClick={() => setIsDriveModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            Drive Vault
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Workspace Switcher */}
      <div className="max-w-7xl mx-auto mb-6 flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'sovereign_earth' as const, label: 'Sovereign Earth' },
          { id: 'last_human' as const, label: 'The Last Human' },
          { id: 'evidence_game' as const, label: 'Evidence Archives' },
          { id: 'babel_expedition' as const, label: 'Babel Expedition' },
          { id: 'match_replay' as const, label: 'Match Replay' },
          { id: 'tesla_ecosystem' as const, label: 'Tesla Eco-Sim' },
          { id: 'arcade_flight' as const, label: 'Arcade Flight' },
        ].map((link) => (
          <button
            key={link.id}
            onClick={() => setEngineMode(link.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border ${
              engineMode === link.id
                ? 'bg-amber-500 text-black border-amber-400 font-bold'
                : 'bg-[#11141D] text-slate-300 border-slate-800'
            }`}
          >
            {link.label}
          </button>
        ))}
      </div>

      {/* Mode Viewport Rendering */}
      {engineMode === 'sovereign_earth' && (
        <div className="max-w-7xl mx-auto">
          <SovereignEarthGame
            worldState={sovereignWorldState}
            onWorldStateChange={setSovereignWorldState}
            queuedTruthLayerRecordId={queuedTruthLayerRecordId}
            onClearQueuedTruthLayerRecord={() => setQueuedTruthLayerRecordId(null)}
            onOpenTruthLayerArchives={(recordId) => {
              setEvidenceBridgeTarget({ subView: 'archives', recordId });
              setEngineMode('evidence_game');
            }}
          />
        </div>
      )}

      {engineMode === 'last_human' && (
        <div className="max-w-7xl mx-auto">
          <LastHumanGame
            gameState={lastHumanState}
            onGameStateChange={setLastHumanState}
          />
        </div>
      )}

      {engineMode === 'evidence_game' && (
        <div className="max-w-7xl mx-auto">
          <IlluminatiEvidenceGame
            initialSubView={evidenceBridgeTarget.subView}
            initialArchiveRecordId={evidenceBridgeTarget.recordId}
            appliedTruthLayerIds={sovereignWorldState.appliedTruthLayerIds}
            onOpenNimbusEditor={() => setIsNimbusModalOpen(true)}
            onDeployToSovereignEarth={(recordId) => {
              setQueuedTruthLayerRecordId(recordId);
              setEngineMode('sovereign_earth');
            }}
          />
        </div>
      )}

      {engineMode === 'babel_expedition' && (
        <div className="max-w-7xl mx-auto">
          <BabelExpeditionGame />
        </div>
      )}

      {engineMode === 'match_replay' && (
        <div className="max-w-7xl mx-auto">
          <MatchReplayViewer />
        </div>
      )}

      {engineMode === 'tesla_ecosystem' && (
        <div className="max-w-7xl mx-auto">
          <TeslaEcosystemEngine />
        </div>
      )}

      {engineMode === 'arcade_flight' && (
        <div className="max-w-7xl mx-auto space-y-4">
          {/* Arcade Utility Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#11141D] border border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setIsIlluminatiModalOpen(true)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                  isIlluminatiMode
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>Illuminati Archive</span>
              </button>
              <button
                onClick={() => setIsLeaderboardOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>Hall of Fame</span>
              </button>
            </div>
            <button
              onClick={() => setIsMuted(!isMuted)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
              <span>{isMuted ? 'Sound Off' : 'Sound On'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Canvas Stage */}
        <main className="lg:col-span-8 space-y-4">
          <div className="relative group">
            <div className="bg-black rounded-3xl overflow-hidden border border-white/10 shadow-[0_0_100px_-20px_rgba(0,229,255,0.15)] relative aspect-[16/10] transform-gpu">
              
              <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                className="w-full h-full object-contain"
              />

              {/* In-Game Heads-Up Display (HUD) */}
              <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between">
                
                {/* HUD Top Bar */}
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold flex items-center gap-2">
                      <span>Combat Score</span>
                      {isIlluminatiMode && (
                        <span className="text-[9px] bg-amber-500/20 text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/30">
                          3.33x Eye Active
                        </span>
                      )}
                    </div>
                    <div className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-white leading-none">
                      {score}
                    </div>
                  </div>

                  {/* Active Boss HP Bar */}
                  {activeBossHp && (
                    <div className="w-48 sm:w-64 bg-black/60 p-2.5 rounded-2xl border border-purple-500/40 backdrop-blur-md space-y-1">
                      <div className="flex justify-between text-[9px] font-mono font-bold text-purple-300 uppercase">
                        <span>Overlord Dreadnought</span>
                        <span>{activeBossHp.current}/{activeBossHp.max} HP</span>
                      </div>
                      <div className="h-2 w-full bg-purple-950/60 rounded-full overflow-hidden border border-purple-500/30">
                        <div 
                          className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-200"
                          style={{ width: `${Math.max(0, (activeBossHp.current / activeBossHp.max) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Powerups & Status Badges */}
                  <div className="flex flex-col items-end gap-1.5">
                    <AnimatePresence>
                      {activePowerups.map((p) => (
                        <motion.div
                          key={p}
                          initial={{ x: 20, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[10px] font-mono font-bold text-white flex items-center gap-1.5 shadow-lg"
                        >
                          <Zap className="w-3 h-3 text-cyan-400" />
                          <span>{p}</span>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>

                {/* HUD Bottom Bar: Chronos Energy Meter & Wave Status */}
                <div className="flex justify-between items-end">
                  {/* Chronos Meter */}
                  <div className="bg-black/50 backdrop-blur-md p-3 rounded-2xl border border-white/10 space-y-1 w-44">
                    <div className="flex items-center justify-between text-[9px] font-mono text-slate-300 font-bold uppercase">
                      <span className="flex items-center gap-1 text-purple-400">
                        <Compass className="w-3 h-3" /> Chronos [Shift]
                      </span>
                      <span>{chronosEnergy}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all"
                        style={{ width: `${chronosEnergy}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                    <span className="px-2.5 py-1 rounded-xl bg-black/40 border border-white/10">
                      Wave {wave}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-black/40 border border-white/10">
                      High Score: {highScore}
                    </span>
                  </div>
                </div>
              </div>

              {/* Start & Game Over Overlays */}
              <AnimatePresence>
                {(gameState === 'idle' || gameState === 'gameover') && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center pointer-events-auto"
                  >
                    <div className="max-w-md space-y-6">
                      <div className="flex justify-center -space-x-3">
                        <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 backdrop-blur-md">
                          <Target className="w-7 h-7" />
                        </div>
                        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 backdrop-blur-md">
                          <Eye className="w-7 h-7" />
                        </div>
                        <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 backdrop-blur-md">
                          <Bot className="w-7 h-7" />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h2 className="text-3xl font-black uppercase italic tracking-tight text-white">
                          {gameState === 'idle' ? activeConfig.title : 'Combat Simulation Concluded'}
                        </h2>
                        <p className="text-slate-400 text-xs leading-relaxed">
                          {gameState === 'idle'
                            ? activeConfig.description
                            : `Final Score: ${score} points | Wave ${wave} | Bosses Slain: ${bossesDefeated}`}
                        </p>
                      </div>

                      {/* Difficulty Selector */}
                      <div className="p-3 bg-white/5 rounded-2xl border border-white/10 space-y-2">
                        <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                          Engagement Difficulty
                        </span>
                        <div className="grid grid-cols-4 gap-2">
                          {(['easy', 'normal', 'hard', 'illuminati'] as const).map((d) => (
                            <button
                              key={d}
                              onClick={() => {
                                setDifficulty(d);
                                if (d === 'illuminati') setIsIlluminatiMode(true);
                              }}
                              className={`py-1.5 text-[10px] font-bold uppercase rounded-xl border transition-all ${
                                difficulty === d
                                  ? 'bg-cyan-500 text-black border-cyan-400 shadow-md shadow-cyan-500/20 font-black'
                                  : 'bg-transparent text-slate-400 border-white/10 hover:bg-white/5'
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Launch Button */}
                      <button
                        onClick={resetGame}
                        className="w-full py-4 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-black font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-cyan-500/25 transition-all flex items-center justify-center gap-2 transform hover:scale-[1.02] active:scale-[0.98]"
                      >
                        {gameState === 'idle' ? (
                          <Play className="w-5 h-5 fill-current" />
                        ) : (
                          <RotateCcw className="w-5 h-5" />
                        )}
                        <span>{gameState === 'idle' ? 'Launch Combat Flight' : 'Relaunch System'}</span>
                      </button>

                      {/* Key Controls Legend */}
                      <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
                        <div className="p-2 bg-white/5 rounded-xl border border-white/10">
                          <span className="text-slate-500 block text-[8px] uppercase">Thrust</span>
                          <span className="text-white font-bold">WASD / Arrows</span>
                        </div>
                        <div className="p-2 bg-white/5 rounded-xl border border-white/10">
                          <span className="text-slate-500 block text-[8px] uppercase">Canons</span>
                          <span className="text-white font-bold">SPACE / F</span>
                        </div>
                        <div className="p-2 bg-white/5 rounded-xl border border-white/10">
                          <span className="text-slate-500 block text-[8px] uppercase">Chronos Warp</span>
                          <span className="text-purple-400 font-bold">SHIFT (Slow)</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Active Build Ribbon */}
          <div className="p-4 bg-slate-900/60 border border-white/10 rounded-2xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <span>Active Build: {activeConfig.title}</span>
                  <span className="text-[9px] text-cyan-400 font-mono">v{activeConfig.version}</span>
                </div>
                <div className="text-[10px] text-slate-400">
                  Author: {activeConfig.author} • Speed: {activeConfig.bulletSpeed} • Archetypes: {activeConfig.enemyArchetypes.join(', ')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsDriveModalOpen(true)}
                className="px-3 py-1.5 text-xs font-bold bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-slate-200 transition-all flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <span>Switch / Import Build</span>
              </button>
            </div>
          </div>
        </main>

        {/* Right Sidebar: AI Director & NIMBUS iQ AI MCP Handshake Panels */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Subsystem Tab Navigation */}
          <div className="p-1 bg-slate-900/80 border border-white/10 rounded-2xl flex gap-1">
            <button
              onClick={() => setActiveTab('director')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                activeTab === 'director'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Gemini 4+ AI</span>
            </button>

            <button
              onClick={() => setActiveTab('mcp')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                activeTab === 'mcp'
                  ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span>Nimbus MCP</span>
            </button>
          </div>

          {/* Active Tab Panel */}
          {activeTab === 'director' ? (
            <AiDirectorPanel
              onLoadGameConfig={handleMountGameConfig}
              activeDirective={activeDirective}
              lastRunStats={lastRunStats}
            />
          ) : (
            <McpPanel onOpenNimbusEditor={() => setIsNimbusModalOpen(true)} />
          )}

          {/* Persistent Stats Widget */}
          <div className="p-4 bg-slate-900/60 border border-white/10 rounded-2xl space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-300">
              <span className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" /> Top Recorded Run
              </span>
              <button
                onClick={() => setIsLeaderboardOpen(true)}
                className="text-[10px] text-cyan-400 hover:underline font-mono"
              >
                View Hall of Fame
              </button>
            </div>
            {leaderboard.length > 0 ? (
              <div className="p-3 bg-black/40 rounded-xl border border-white/5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-black text-white">{leaderboard[0].playerName}</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Wave {leaderboard[0].wave} • Bosses: {leaderboard[0].bossesDefeated}
                  </div>
                </div>
                <div className="text-xl font-black font-mono text-amber-400">
                  {leaderboard[0].score}
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500">No records saved yet.</div>
            )}
          </div>
        </aside>
        </div>
      </div>
      )}

      {/* Modals */}
      <DriveVaultModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        onLoadGameConfig={handleMountGameConfig}
        currentConfig={activeConfig}
      />

      <IlluminatiDossierModal
        isOpen={isIlluminatiModalOpen}
        onClose={() => setIsIlluminatiModalOpen(false)}
        isIlluminatiMode={isIlluminatiMode}
        onToggleIlluminatiMode={(val) => {
          setIsIlluminatiMode(val);
          if (val) setDifficulty('illuminati');
        }}
      />

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        scores={leaderboard}
        onRefreshScores={() => setLeaderboard(driveStorageService.getHighScores())}
      />

      <NimbusStudioModal
        isOpen={isNimbusModalOpen}
        onClose={() => setIsNimbusModalOpen(false)}
      />

      <StudioSimulatorModal
        isOpen={isSimulatorModalOpen}
        initialGameId={engineMode as GameSimulationId}
        onClose={() => setIsSimulatorModalOpen(false)}
      />
    </div>
  );
}
