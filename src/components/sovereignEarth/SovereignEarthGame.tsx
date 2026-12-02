import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  ShieldCheck,
  Download,
  ScrollText,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Cpu,
  Coins,
  Users,
  Wheat,
  Droplets,
  Zap,
  Swords,
  Scale,
  BookOpen,
} from 'lucide-react';
import { STRATEGIC_PROJECTS } from '../../game/content';
import {
  buildReplayManifest,
  createInitialState,
  dispatchCommand,
  getActionById,
  getActionIneligibilityReason,
  getEligibleActionIds,
  replayAndVerifyCampaign,
} from '../../game/engine';
import { AgentDecision, CheckpointHash, WorldState } from '../../game/types';
import { geminiGameService } from '../../services/geminiService';
import { soundFx } from '../../services/audioSynth';

interface SovereignEarthGameProps {
  onOpenTruthLayerArchives?: (recordId?: string) => void;
}

const SPEED_OPTIONS = [0.5, 1, 2, 5] as const;
const PRESET_SEEDS = [4242, 1893, 1776, 2026];

export const SovereignEarthGame: React.FC<SovereignEarthGameProps> = ({
  onOpenTruthLayerArchives,
}) => {
  const [seedInput, setSeedInput] = useState<number>(4242);
  const [worldState, setWorldState] = useState<WorldState>(() => createInitialState(4242));
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<(typeof SPEED_OPTIONS)[number]>(1);
  const [showChronicle, setShowChronicle] = useState<boolean>(false);

  // Verification Drawer State
  const [verifyReport, setVerifyReport] = useState<{
    allMatched: boolean;
    mismatchedYears: number[];
    checkpoints: CheckpointHash[];
    verifiedAt: string;
  } | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  // Server-Side Gemini 4 Advisor State
  const [advisorAvailable, setAdvisorAvailable] = useState<boolean | null>(null);
  const [advisorLoading, setAdvisorLoading] = useState<boolean>(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);
  const [decision, setDecision] = useState<AgentDecision | null>(null);

  const worldRef = useRef(worldState);
  worldRef.current = worldState;

  useEffect(() => {
    geminiGameService
      .checkHealth()
      .then((h) => setAdvisorAvailable(h.advisorConfigured))
      .catch(() => setAdvisorAvailable(false));
  }, []);

  // Auto-playback interval (affects cadence ONLY, never deterministic outcomes)
  useEffect(() => {
    if (!isPlaying || worldState.status !== 'active') {
      if (worldState.status !== 'active' && isPlaying) {
        setIsPlaying(false);
      }
      return;
    }

    const intervalMs = Math.max(280, Math.round(1600 / playbackSpeed));
    const timer = window.setInterval(() => {
      setWorldState((prev) => {
        if (prev.status !== 'active') return prev;
        return dispatchCommand(prev, { type: 'ADVANCE_YEAR' });
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, playbackSpeed, worldState.status]);

  const eligibleIds = useMemo(() => new Set(getEligibleActionIds(worldState)), [worldState]);

  const handleAuthorizeDirective = (actionId: string) => {
    setWorldState((prev) => dispatchCommand(prev, { type: 'AUTHORIZE_DIRECTIVE', actionId }));
    soundFx.playPowerup();
  };

  const handleStepYear = () => {
    if (worldState.status !== 'active') return;
    setWorldState((prev) => dispatchCommand(prev, { type: 'ADVANCE_YEAR' }));
    soundFx.playLaser(540);
  };

  const handleNewCampaign = (nextSeed: number) => {
    setIsPlaying(false);
    setSeedInput(nextSeed);
    setWorldState(createInitialState(nextSeed));
    setDecision(null);
    setAdvisorError(null);
    setVerifyReport(null);
    soundFx.playPowerup();
  };

  const handleReplayFromStart = async () => {
    setIsPlaying(false);
    const history = worldState.commandHistory;
    if (history.length === 0) {
      setWorldState(createInitialState(worldState.seed));
      return;
    }
    const result = await replayAndVerifyCampaign(worldState.seed, history);
    setWorldState(result.finalState);
    setVerifyReport({
      allMatched: result.finalState.stateChecksum === worldState.stateChecksum,
      mismatchedYears: result.mismatchedYears,
      checkpoints: result.checkpoints,
      verifiedAt: new Date().toLocaleTimeString(),
    });
    soundFx.playNimbusPointDing();
  };

  const handleVerifyReplay = async () => {
    setIsVerifying(true);
    try {
      const firstRun = await replayAndVerifyCampaign(worldState.seed, worldState.commandHistory);
      const secondRun = await replayAndVerifyCampaign(
        worldState.seed,
        worldState.commandHistory,
        firstRun.checkpoints
      );
      const checksumMatch =
        firstRun.finalState.stateChecksum === worldState.stateChecksum &&
        secondRun.finalState.stateChecksum === worldState.stateChecksum;

      setVerifyReport({
        allMatched: secondRun.allMatched && checksumMatch,
        mismatchedYears: secondRun.mismatchedYears,
        checkpoints: secondRun.checkpoints,
        verifiedAt: new Date().toLocaleTimeString(),
      });
      soundFx.playNimbusPointDing();
    } finally {
      setIsVerifying(false);
    }
  };

  const handleExportReplay = async () => {
    const manifest = await buildReplayManifest(worldState);
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sovereign-earth-seed-${worldState.seed}-yr${worldState.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConsultAdvisor = async () => {
    setAdvisorLoading(true);
    setAdvisorError(null);
    try {
      const res = await geminiGameService.getSovereignAdvice(worldRef.current);
      setDecision(res);
      soundFx.playPowerup();
    } catch (err) {
      setAdvisorError(err instanceof Error ? err.message : 'Advisor request unavailable.');
    } finally {
      setAdvisorLoading(false);
    }
  };

  const resourceCards = [
    {
      key: 'treasury' as const,
      label: 'Treasury',
      val: worldState.resources.treasury,
      net: worldState.lastAnnualNet.treasury,
      icon: <Coins className="w-4 h-4 text-amber-400" />,
      warnAt: 20,
    },
    {
      key: 'population' as const,
      label: 'Population',
      val: worldState.resources.population,
      net: worldState.lastAnnualNet.population,
      icon: <Users className="w-4 h-4 text-sky-400" />,
      warnAt: 35,
    },
    {
      key: 'food' as const,
      label: 'Food',
      val: worldState.resources.food,
      net: worldState.lastAnnualNet.food,
      icon: <Wheat className="w-4 h-4 text-emerald-400" />,
      warnAt: 20,
    },
    {
      key: 'water' as const,
      label: 'Water',
      val: worldState.resources.water,
      net: worldState.lastAnnualNet.water,
      icon: <Droplets className="w-4 h-4 text-cyan-400" />,
      warnAt: 20,
    },
    {
      key: 'energy' as const,
      label: 'Energy',
      val: worldState.resources.energy,
      net: worldState.lastAnnualNet.energy,
      icon: <Zap className="w-4 h-4 text-yellow-400" />,
      warnAt: 15,
    },
  ];

  const metricBars = [
    { key: 'stability' as const, label: 'Stability', val: worldState.metrics.stability, color: 'bg-emerald-500' },
    { key: 'loyalty' as const, label: 'Loyalty', val: worldState.metrics.loyalty, color: 'bg-sky-500' },
    { key: 'economy' as const, label: 'Economy', val: worldState.metrics.economy, color: 'bg-amber-500' },
    { key: 'technology' as const, label: 'Technology', val: worldState.metrics.technology, color: 'bg-indigo-500' },
    { key: 'military' as const, label: 'Military', val: worldState.metrics.military, color: 'bg-rose-500' },
  ];

  const directivesLeft = worldState.maxDirectivesPerYear - worldState.directivesUsedThisYear;

  return (
    <div className="space-y-6">
      {/* Hero Banner & Deterministic Identity */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/30 bg-[#0D1018]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.12),transparent_55%),radial-gradient(circle_at_bottom_left,rgba(56,189,248,0.1),transparent_50%)] pointer-events-none" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber-300">
              <span>Aurion Imperium</span>
              <span aria-hidden="true">·</span>
              <span>Ruleset {worldState.rulesetVersion}</span>
              <span aria-hidden="true">·</span>
              <span>Seed {worldState.seed}</span>
              <span aria-hidden="true">·</span>
              <span>Cursor {worldState.rngCursor}</span>
              <span aria-hidden="true">·</span>
              <span>Hash {worldState.stateChecksum.slice(0, 8)}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-amber-100">
              Sovereign Earth: Nexus
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Command Aurion Imperium across a deterministic 20-year campaign against the Valkar Dominion. Authorize up to 3 strategic directives per year, monitor TruthLayer historical precedents, and verify every turn with SHA-256 replay hashes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-xs font-mono text-slate-400 mr-1">Seed:</span>
            {PRESET_SEEDS.map((s) => (
              <button
                key={s}
                onClick={() => handleNewCampaign(s)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition-colors ${
                  worldState.seed === s
                    ? 'bg-amber-500 text-black border-amber-400 font-bold'
                    : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-amber-500/40'
                }`}
              >
                {s}
              </button>
            ))}
            <input
              type="number"
              value={seedInput}
              onChange={(e) => setSeedInput(Number(e.target.value) || 1)}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-slate-100 focus:outline-none focus:border-amber-400"
              aria-label="Custom campaign seed"
            />
            <button
              onClick={() => handleNewCampaign(seedInput)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-100 whitespace-nowrap"
            >
              Start Seed
            </button>
          </div>
        </div>
      </div>

      {/* NEXUS Campaign Control & Replay Verification Bar */}
      <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 font-mono text-xs font-bold text-amber-200 tabular-nums">
            YEAR {String(worldState.year).padStart(2, '0')} / {worldState.maxYears}
          </div>

          <button
            onClick={handleStepYear}
            disabled={worldState.status !== 'active'}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Step Year</span>
          </button>

          <button
            onClick={() => setIsPlaying((p) => !p)}
            disabled={worldState.status !== 'active'}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-1.5 whitespace-nowrap"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 text-amber-400" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{isPlaying ? 'Pause' : 'Run Auto'}</span>
          </button>

          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                onClick={() => setPlaybackSpeed(spd)}
                className={`px-2 py-1 rounded text-[11px] font-mono transition-colors ${
                  playbackSpeed === spd
                    ? 'bg-amber-500 text-black font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleReplayFromStart}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
            <span>Replay from Start</span>
          </button>

          <button
            onClick={handleVerifyReplay}
            disabled={isVerifying}
            className="px-3 py-2 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isVerifying ? 'Hashing...' : 'Verify Replay'}</span>
          </button>

          <button
            onClick={() => setShowChronicle((c) => !c)}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <ScrollText className="w-3.5 h-3.5 text-amber-400" />
            <span>Chronicle ({worldState.log.length})</span>
          </button>

          <button
            onClick={handleExportReplay}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-amber-300" />
            <span>Export Replay</span>
          </button>
        </div>
      </div>

      {/* Victory / Failure Outcome Banner */}
      {worldState.status !== 'active' && (
        <div
          className={`rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            worldState.status.startsWith('victory')
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-100'
              : 'bg-rose-950/40 border-rose-500/40 text-rose-100'
          }`}
        >
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase font-bold tracking-wider">
              {worldState.status.startsWith('victory') ? 'Campaign Victory' : 'Campaign Terminated'}
            </div>
            <p className="text-sm leading-relaxed">{worldState.outcomeReason}</p>
          </div>
          <button
            onClick={() => handleNewCampaign(worldState.seed)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap shrink-0"
          >
            Restart Seed {worldState.seed}
          </button>
        </div>
      )}

      {/* SHA-256 Replay Verification Report */}
      {verifyReport && (
        <div className="bg-[#0B0F17] border border-emerald-500/35 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>
                {verifyReport.allMatched
                  ? `Deterministic SHA-256 Replay Verified (${verifyReport.checkpoints.length} checkpoints matched)`
                  : `Replay Divergence Detected at Years: ${verifyReport.mismatchedYears.join(', ')}`}
              </span>
            </div>
            <button
              onClick={() => setVerifyReport(null)}
              className="text-xs font-mono text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
            {verifyReport.checkpoints.map((cp, idx) => (
              <div
                key={`${cp.year}-${idx}`}
                className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] font-mono space-y-1"
              >
                <div className="flex justify-between text-amber-300 font-bold">
                  <span>Year {String(cp.year).padStart(2, '0')}</span>
                  <span className="text-slate-500">c:{cp.rngCursor}</span>
                </div>
                <div className="text-emerald-400 truncate" title={cp.sha256}>
                  sha256:{cp.sha256.slice(0, 18)}...
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Five Core Resources Telemetry */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {resourceCards.map((res) => {
          const isLow = res.val < res.warnAt;
          return (
            <div
              key={res.key}
              className={`p-4 rounded-2xl border bg-[#11141D] ${
                isLow ? 'border-rose-500/50' : 'border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5 font-medium">
                  {res.icon}
                  {res.label}
                </span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    res.net >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {res.net >= 0 ? `+${res.net}` : res.net}/yr
                </span>
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
                {res.val}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Institutional Health, Cities & Directives (8 cols) vs Rival, Event & Advisor (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 space-y-6">
          {/* 5 Institutional Scores & 3 Specialized Cities */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-amber-100 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-400" />
                  <span>Institutional Readiness</span>
                </h2>
                <span className="text-xs font-mono text-slate-400">Threshold &gt; 10</span>
              </div>
              <div className="space-y-3">
                {metricBars.map((m) => (
                  <div key={m.key} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300 font-medium">{m.label}</span>
                      <span className="font-mono font-bold text-white tabular-nums">{m.val}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full ${m.color} transition-all duration-300`}
                        style={{ width: `${m.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-amber-100 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-amber-400" />
                  <span>Aurion Cities (3)</span>
                </h2>
                <span className="text-xs font-mono text-slate-400">Annual Yields</span>
              </div>
              <div className="space-y-2.5">
                {worldState.cities.map((city) => (
                  <div
                    key={city.id}
                    className="p-3 rounded-xl bg-slate-950/75 border border-slate-800/90 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-100">
                        {city.name}{' '}
                        <span className="text-amber-400 font-mono">Lv.{city.level}</span>
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {Math.round(city.populationShare * 100)}% pop
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">{city.specialty}</div>
                    <div className="flex flex-wrap gap-2 text-[11px] font-mono text-emerald-300">
                      <span>+{city.annualYield.treasury ?? 0} Trs</span>
                      <span>+{city.annualYield.food ?? 0} Food</span>
                      <span>+{city.annualYield.water ?? 0} H2O</span>
                      <span>+{city.annualYield.energy ?? 0} Eng</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 8 Strategic Directives */}
          <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-amber-100">
                  Strategic Directives
                </h2>
                <p className="text-xs text-slate-400">
                  Authorize up to 3 directives per year before advancing simulation state.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 font-mono text-xs font-bold text-amber-200 tabular-nums">
                {directivesLeft} / {worldState.maxDirectivesPerYear} Remaining
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STRATEGIC_PROJECTS.map((project) => {
                const isEligible = eligibleIds.has(project.id);
                const reason = getActionIneligibilityReason(worldState, project);
                const isCompleted =
                  !project.repeatable && worldState.completedOneTimeProjects.includes(project.id);
                const isRecommended = decision?.advice.recommendedActionIds.includes(project.id);

                return (
                  <div
                    key={project.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 transition-colors ${
                      isRecommended
                        ? 'bg-indigo-950/30 border-indigo-400/60'
                        : isEligible
                        ? 'bg-slate-950/75 border-slate-800 hover:border-amber-500/40'
                        : 'bg-slate-950/40 border-slate-900 opacity-75'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase text-amber-400">
                          {project.category}
                        </span>
                        {isRecommended && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-400/40">
                            Advisor Pick
                          </span>
                        )}
                        {isCompleted && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Built
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-white">{project.name}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{project.description}</p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                      <div className="flex flex-wrap gap-2 text-[11px] font-mono text-slate-300">
                        <span className="text-amber-300">
                          Cost:{' '}
                          {Object.entries(project.cost)
                            .map(([k, v]) => `${v} ${k}`)
                            .join(', ')}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAuthorizeDirective(project.id)}
                        disabled={!isEligible}
                        title={reason ?? 'Authorize directive'}
                        className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                          isEligible
                            ? 'bg-amber-500 hover:bg-amber-400 text-black'
                            : 'bg-slate-900 text-slate-500 cursor-not-allowed border border-slate-800'
                        }`}
                      >
                        {isEligible ? 'Authorize Directive' : reason}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Valkar Rivalry, Active Event + TruthLayer Bridge, Gemini 4 Advisor */}
        <div className="lg:col-span-4 space-y-5">
          {/* Valkar Dominion Telemetry */}
          <div className="bg-[#11141D] border border-rose-500/30 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-rose-200 flex items-center gap-2">
                <Swords className="w-4 h-4 text-rose-400" />
                <span>{worldState.valkar.name}</span>
              </h2>
              <span className="text-xs font-mono text-rose-300">
                Tension {worldState.valkar.diplomacyTension}%
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400 text-[10px]">Military</div>
                <div className="text-white font-bold">{worldState.valkar.military}</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400 text-[10px]">Tech</div>
                <div className="text-white font-bold">{worldState.valkar.technology}</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-slate-400 text-[10px]">Aggression</div>
                <div className="text-rose-300 font-bold">{worldState.valkar.aggression}</div>
              </div>
            </div>

            <div className="text-xs text-slate-300 bg-slate-950/70 p-3 rounded-xl border border-slate-800">
              <span className="text-rose-400 font-semibold">Last Seeded Move: </span>
              {worldState.valkar.lastMoveLabel}
            </div>
          </div>

          {/* Active Event Card & TruthLayer Provenance Bridge */}
          <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-amber-400 font-semibold">
                Active Simulation Event
              </span>
              {worldState.activeEvent?.truthLayerSource && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  TruthLayer · {worldState.activeEvent.truthLayerSource.provenance}
                </span>
              )}
            </div>

            {worldState.activeEvent ? (
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-white">{worldState.activeEvent.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {worldState.activeEvent.summary}
                </p>

                {worldState.activeEvent.truthLayerSource && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/25 space-y-1.5 text-[11px] font-mono">
                    <div className="text-slate-400">
                      Archive: {worldState.activeEvent.truthLayerSource.archiveReference}
                    </div>
                    <div className="text-emerald-400">
                      Digest: {worldState.activeEvent.truthLayerSource.shortHash}
                    </div>
                    {onOpenTruthLayerArchives && (
                      <button
                        onClick={() =>
                          onOpenTruthLayerArchives(worldState.activeEvent?.truthLayerSource?.recordId)
                        }
                        className="mt-1 inline-flex items-center gap-1 text-amber-300 hover:underline font-sans font-semibold text-xs"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Inspect Primary Record in Evidence Archives
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No event card resolved yet. Authorize Year 01 directives and click Step Year to draw the first seeded event.
              </p>
            )}
          </div>

          {/* Server-Side Gemini 4 Strategic Advisor (Read-Only Boundary) */}
          <div className="bg-[#11141D] border border-indigo-500/35 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-mono text-indigo-300 font-semibold">
                  <Cpu className="w-4 h-4" />
                  <span>Gemini 4 Strategy Advisor</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Read-only analysis · Allowlisted directives only
                </p>
              </div>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  advisorAvailable
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {advisorAvailable === null ? 'Checking' : advisorAvailable ? 'Server Ready' : 'Offline Mode'}
              </span>
            </div>

            <button
              onClick={handleConsultAdvisor}
              disabled={advisorLoading || worldState.status !== 'active'}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>{advisorLoading ? 'Analyzing WorldState...' : 'Request Strategic Advice'}</span>
            </button>

            {advisorError && (
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>{advisorError} Simulation remains 100% playable deterministically.</span>
              </div>
            )}

            {decision && (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-indigo-300">
                    <span>Confidence {decision.advice.confidence}%</span>
                    <span>Allowlist {decision.allowlistValidated ? 'Verified' : 'Filtered'}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{decision.advice.summary}</p>
                  <p className="text-slate-400 text-[11px] leading-relaxed">{decision.reasoning}</p>
                </div>

                {decision.advice.recommendedActionIds.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-slate-400">
                      Validated Recommendations:
                    </div>
                    {decision.advice.recommendedActionIds.map((actionId) => {
                      const proj = getActionById(actionId);
                      const isStillEligible = eligibleIds.has(actionId);
                      if (!proj) return null;
                      return (
                        <button
                          key={actionId}
                          onClick={() => handleAuthorizeDirective(actionId)}
                          disabled={!isStillEligible}
                          className="w-full p-2.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 disabled:opacity-40 border border-indigo-400/40 text-left flex items-center justify-between"
                        >
                          <span className="font-semibold text-indigo-100">{proj.name}</span>
                          <span className="font-mono text-[11px] text-amber-300">
                            {isStillEligible ? 'Authorize →' : 'Used'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {decision.advice.resourceRisks.length > 0 && (
                  <ul className="text-[11px] text-amber-300/90 space-y-1 list-disc pl-4">
                    {decision.advice.resourceRisks.map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable Campaign Event Chronicle */}
      {showChronicle && (
        <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-display text-base font-bold text-amber-100">
              Deterministic Event Chronicle ({worldState.commandHistory.length} recorded commands)
            </h3>
            <button
              onClick={() => setShowChronicle(false)}
              className="text-xs font-mono text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
            {worldState.log.map((entry, idx) => (
              <div
                key={`${entry.year}-${idx}`}
                className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-100">
                    <span className="font-mono text-amber-400 mr-2">
                      YR {String(entry.year).padStart(2, '0')}
                    </span>
                    {entry.title}
                  </div>
                  <p className="text-xs text-slate-400">{entry.detail}</p>
                </div>
                <span className="font-mono text-[11px] text-slate-500 shrink-0">
                  #{entry.checksum.slice(0, 8)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
