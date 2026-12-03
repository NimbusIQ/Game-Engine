import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Play,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  GAME_SIMULATION_META,
  GameSimulationId,
  GameSimulationReport,
  runAllGameSimulations,
  runGameSimulation,
  StudioSimulationSuiteReport,
} from '../services/gameSimulatorService';
import { soundFx } from '../services/audioSynth';

interface StudioSimulatorModalProps {
  isOpen: boolean;
  initialGameId: GameSimulationId;
  onClose: () => void;
}

export const StudioSimulatorModal: React.FC<StudioSimulatorModalProps> = ({
  isOpen,
  initialGameId,
  onClose,
}) => {
  const [selectedGameId, setSelectedGameId] = useState<GameSimulationId>(initialGameId);
  const [seed, setSeed] = useState<number>(4242);
  const [suiteReport, setSuiteReport] = useState<StudioSimulationSuiteReport | null>(null);
  const [singleReport, setSingleReport] = useState<GameSimulationReport | null>(null);

  useEffect(() => {
    setSelectedGameId(initialGameId);
  }, [initialGameId]);

  useEffect(() => {
    if (isOpen && !suiteReport && !singleReport) {
      setSuiteReport(runAllGameSimulations(seed));
    }
  }, [isOpen, seed, suiteReport, singleReport]);

  if (!isOpen) return null;

  const handleRunSelected = () => {
    const rep = runGameSimulation(selectedGameId, seed);
    setSingleReport(rep);
    setSuiteReport(null);
    soundFx.playNimbusPointDing();
  };

  const handleRunAll = () => {
    const suite = runAllGameSimulations(seed);
    setSuiteReport(suite);
    setSingleReport(null);
    soundFx.playNimbusPointDing();
  };

  const reportsToDisplay: GameSimulationReport[] = suiteReport
    ? suiteReport.reports
    : singleReport
    ? [singleReport]
    : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl bg-[#0B0E15] border border-amber-500/35 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#11141D] border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
              <Cpu className="w-4 h-4" />
              <span>Headless Multi-Game Diagnostic Harness</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">
              Game Studio Simulator &amp; Bug-Fix Verifier
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="Close simulator modal"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Control Strip */}
        <div className="px-6 py-4 bg-[#0D1018] border-b border-slate-800 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {GAME_SIMULATION_META.map((meta) => {
              const reportMatch = reportsToDisplay.find((r) => r.id === meta.id);
              const isSelected = selectedGameId === meta.id;
              return (
                <button
                  key={meta.id}
                  onClick={() => setSelectedGameId(meta.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold truncate">{meta.title}</span>
                    {reportMatch && (
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          reportMatch.passed ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                      />
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                    {meta.subtitle}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="sim-seed-input" className="text-xs font-mono text-slate-400">
                Seed:
              </label>
              <input
                id="sim-seed-input"
                type="number"
                value={seed}
                onChange={(e) => setSeed(Math.max(1, Number(e.target.value) || 4242))}
                className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleRunSelected}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Simulate Selected Game</span>
              </button>

              <button
                onClick={handleRunAll}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Simulate All 7 Games</span>
              </button>
            </div>
          </div>
        </div>

        {/* Report Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {suiteReport && (
            <div
              className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                suiteReport.failedGames === 0
                  ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-100'
                  : 'bg-rose-950/35 border-rose-500/40 text-rose-100'
              }`}
            >
              <div className="flex items-center gap-2.5 text-sm font-bold">
                {suiteReport.failedGames === 0 ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-rose-400" />
                )}
                <span>
                  {suiteReport.passedGames} / {suiteReport.totalGames} Games Passed ·{' '}
                  {suiteReport.passedChecks} / {suiteReport.totalChecks} Invariants Verified
                </span>
              </div>
              <span className="text-xs font-mono text-slate-300">
                Seed {suiteReport.seed} · Deterministic Suite
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {reportsToDisplay.map((rep) => (
              <div
                key={rep.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  rep.passed
                    ? 'bg-[#11141D] border-emerald-500/30'
                    : 'bg-rose-950/15 border-rose-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">{rep.title}</h3>
                    <div className="text-[11px] font-mono text-slate-400">
                      Completed in {rep.durationMs} ms
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold uppercase ${
                      rep.passed
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {rep.passed ? 'All Passed' : 'Failed'}
                  </span>
                </div>

                {/* Invariants Checklist */}
                <div className="space-y-1.5">
                  {rep.checks.map((chk, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/90 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                          {chk.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          )}
                          <span>{chk.name}</span>
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            chk.passed ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {chk.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 pl-5">{chk.detail}</div>
                    </div>
                  ))}
                </div>

                {/* Telemetry Summary */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Object.entries(rep.telemetrySummary).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[10px] font-mono text-amber-200"
                    >
                      {k}: {String(v)}
                    </span>
                  ))}
                </div>

                {/* Fixed Bugs Verified */}
                <div className="pt-2 border-t border-slate-800/80 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-cyan-300 font-bold">
                    Audit Fixes Verified
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                    {rep.fixedBugsVerified.map((fix, i) => (
                      <li key={i}>{fix}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
