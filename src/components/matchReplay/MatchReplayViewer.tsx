import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Upload,
  Download,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { MatchTelemetry, BoardUnitSnapshot, validateMatchTelemetry } from './types';
import { SAMPLE_MATCH_TELEMETRY } from './sampleTelemetry';
import { soundFx } from '../../services/audioSynth';

const GRID_COLS = 8;
const GRID_ROWS = 6;
const CANVAS_W = 800;
const CANVAS_H = 520;

export const MatchReplayViewer: React.FC = () => {
  const [telemetry, setTelemetry] = useState<MatchTelemetry>(SAMPLE_MATCH_TELEMETRY);
  const [turnIndex, setTurnIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [animProgress, setAnimProgress] = useState<number>(1);
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false);
  const [rawJsonInput, setRawJsonInput] = useState<string>('');
  const [importError, setImportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const safeTurnIndex = Math.min(turnIndex, Math.max(0, telemetry.timeline.length - 1));
  const currentFrame = telemetry.timeline[safeTurnIndex] || telemetry.timeline[0];
  const prevFrame = safeTurnIndex > 0 ? telemetry.timeline[safeTurnIndex - 1] : null;

  // Auto-advance playback timer
  useEffect(() => {
    if (!isPlaying || telemetry.timeline.length <= 1) return;
    const intervalMs = Math.round(1300 / speed);
    const timer = setInterval(() => {
      setTurnIndex((prev) => {
        if (prev >= telemetry.timeline.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, speed, telemetry.timeline.length]);

  // Smooth turn animation interpolation (0 -> 1)
  useEffect(() => {
    setAnimProgress(0);
    let rafId = 0;
    const start = performance.now();
    const duration = Math.max(180, Math.round(650 / speed));

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimProgress(eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [turnIndex, speed]);

  // Sound feedback on turn step when playing
  useEffect(() => {
    if (!isPlaying || !currentFrame) return;
    const hasSkill = currentFrame.actions.some((a) => a.action_type === 'SKILL_ATTACK');
    const hasHeal = currentFrame.actions.some((a) => a.action_type === 'SKILL_HEAL');
    if (hasSkill) soundFx.playLaser(620);
    else if (hasHeal) soundFx.playPowerup();
  }, [turnIndex, isPlaying, currentFrame]);

  // Render tactical grid and unit telemetry on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentFrame) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const padX = 56;
    const padY = 48;
    const boardW = CANVAS_W - padX * 2;
    const boardH = CANVAS_H - padY * 2;
    const cellW = boardW / GRID_COLS;
    const cellH = boardH / GRID_ROWS;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Background slate obsidian
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw grid squares & coordinates
    for (let gx = 0; gx < GRID_COLS; gx++) {
      for (let gy = 0; gy < GRID_ROWS; gy++) {
        const rx = padX + gx * cellW;
        const ry = padY + gy * cellH;
        ctx.fillStyle = (gx + gy) % 2 === 0 ? 'rgba(30, 41, 59, 0.35)' : 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(rx, ry, cellW, cellH);
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx, ry, cellW, cellH);
      }
    }

    // Coordinate labels
    ctx.fillStyle = '#64748B';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let gx = 0; gx < GRID_COLS; gx++) {
      ctx.fillText(`X:${gx}`, padX + gx * cellW + cellW / 2, padY - 14);
    }
    ctx.textAlign = 'right';
    for (let gy = 0; gy < GRID_ROWS; gy++) {
      ctx.fillText(`Y:${gy}`, padX - 12, padY + gy * cellH + cellH / 2 + 4);
    }

    // Build lookup map of interpolated positions
    const unitCoords = new Map<string, { cx: number; cy: number; unit: BoardUnitSnapshot }>();
    currentFrame.board_state.forEach((unit) => {
      const prevUnit = prevFrame?.board_state.find((u) => u.unit_id === unit.unit_id);
      const startX = prevUnit ? prevUnit.position.x : unit.position.x;
      const startY = prevUnit ? prevUnit.position.y : unit.position.y;

      const interpX = startX + (unit.position.x - startX) * animProgress;
      const interpY = startY + (unit.position.y - startY) * animProgress;

      unitCoords.set(unit.unit_id, {
        cx: padX + interpX * cellW + cellW / 2,
        cy: padY + interpY * cellH + cellH / 2,
        unit,
      });
    });

    // Draw movement trails & action arcs for this turn
    currentFrame.actions.forEach((action) => {
      const actorEntry = unitCoords.get(action.actor);
      if (!actorEntry) return;

      if (action.action_type === 'MOVE' && action.details.from && action.details.to) {
        const fx = padX + action.details.from.x * cellW + cellW / 2;
        const fy = padY + action.details.from.y * cellH + cellH / 2;
        const tx = padX + action.details.to.x * cellW + cellW / 2;
        const ty = padY + action.details.to.y * cellH + cellH / 2;

        ctx.save();
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.restore();
      }

      const targetIds = action.details.targets || (action.details.target ? [action.details.target] : []);
      targetIds.forEach((tid) => {
        const targetEntry = unitCoords.get(tid);
        if (!targetEntry) return;

        const isHeal = action.action_type === 'SKILL_HEAL';
        const isSkill = action.action_type === 'SKILL_ATTACK';
        const lineColor = isHeal ? '#10B981' : isSkill ? '#F59E0B' : '#38BDF8';

        ctx.save();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = isSkill ? 3 : 2;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(actorEntry.cx, actorEntry.cy);
        ctx.lineTo(targetEntry.cx, targetEntry.cy);
        ctx.stroke();

        // Impact pulse ring on target
        ctx.beginPath();
        ctx.arc(targetEntry.cx, targetEntry.cy, 24 + (1 - animProgress) * 10, 0, Math.PI * 2);
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Damage or Heal callout
        const valText = isHeal
          ? `+${action.details.heal ?? 0} HP`
          : `-${action.details.damage ?? 0}${action.details.is_critical ? ' CRIT' : ''}`;
        ctx.fillStyle = isHeal ? '#34D399' : action.details.is_critical ? '#FDE047' : '#F8FAFC';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(valText, targetEntry.cx, targetEntry.cy - 28 - animProgress * 6);
        ctx.restore();
      });
    });

    // Draw Units
    unitCoords.forEach(({ cx, cy, unit }) => {
      const isTeamA = unit.unit_id.startsWith('TeamA');
      const primaryColor = isTeamA ? '#F59E0B' : '#38BDF8';
      const fillColor = isTeamA ? '#78350F' : '#0C4A6E';

      ctx.save();
      if (!unit.is_alive) {
        ctx.globalAlpha = 0.28;
      }

      // Cooldown outer ring if skill_cooldown > 0
      if (unit.is_alive && unit.skill_cooldown > 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, 24, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.min(3, unit.skill_cooldown)) / 3);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Token circle
      ctx.beginPath();
      ctx.arc(cx, cy, 19, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = primaryColor;
      ctx.stroke();

      // Unit role initial
      const roleShort = unit.unit_id.includes('Tank')
        ? 'TNK'
        : unit.unit_id.includes('DPS')
        ? 'DPS'
        : 'SUP';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(unit.is_alive ? roleShort : 'K.O.', cx, cy + 4);

      // Nameplate
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(unit.name, cx, cy + 33);

      // HP Bar
      const barW = 46;
      const barH = 5;
      const bx = cx - barW / 2;
      const by = cy - 29;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(bx, by, barW, barH);
      const hpRatio = Math.max(0, Math.min(1, unit.hp / (unit.max_hp || 1)));
      ctx.fillStyle = hpRatio > 0.5 ? '#10B981' : hpRatio > 0.25 ? '#F59E0B' : '#EF4444';
      ctx.fillRect(bx, by, barW * hpRatio, barH);

      ctx.restore();
    });
  }, [currentFrame, prevFrame, animProgress]);

  const handleImportJson = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(rawJsonInput);
      const result = validateMatchTelemetry(parsed);
      if (!result.valid || !result.data) {
        setImportError(result.error || 'Telemetry schema validation failed.');
        return;
      }
      setTelemetry(result.data);
      setTurnIndex(0);
      setIsPlaying(false);
      setIsImportOpen(false);
      soundFx.playPowerup();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Invalid JSON syntax.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawJsonInput(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([JSON.stringify(telemetry, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `match_telemetry_${telemetry.match_header.match_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const winnerLabel = useMemo(() => {
    if (telemetry.match_header.winner === 'TeamA') return telemetry.match_header.faction_a;
    if (telemetry.match_header.winner === 'TeamB') return telemetry.match_header.faction_b;
    return 'Draw';
  }, [telemetry]);

  return (
    <div className="space-y-6">
      {/* Match Header Strip */}
      <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono">
            <span>Match #{telemetry.match_header.match_id}</span>
            <span aria-hidden="true">·</span>
            <span>Seed {telemetry.match_header.seed}</span>
            <span aria-hidden="true">·</span>
            <span>{telemetry.match_header.total_turns} Turns</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">Winner: {winnerLabel}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-amber-100 tracking-wide">
            {telemetry.match_header.faction_a} vs. {telemetry.match_header.faction_b}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadSample}
            className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>Export JSON</span>
          </button>
          <button
            onClick={() => {
              setRawJsonInput(JSON.stringify(telemetry, null, 2));
              setImportError(null);
              setIsImportOpen(true);
            }}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Load Telemetry JSON</span>
          </button>
        </div>
      </div>

      {/* Main Split Stage: Canvas Arena + Turn Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Tactical Canvas Stage (8 cols) */}
        <div className="lg:col-span-8 bg-[#11141D] border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
            <span>Turn {currentFrame.turn} of {telemetry.timeline.length}</span>
            <div className="flex items-center gap-4">
              <span className="text-amber-400">{telemetry.match_header.faction_a}</span>
              <span aria-hidden="true">·</span>
              <span className="text-sky-400">{telemetry.match_header.faction_b}</span>
            </div>
          </div>

          <div className="bg-[#080A0F] rounded-xl border border-slate-800 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-auto block"
            />
          </div>

          {/* Playback Controls & Scrubber */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setTurnIndex(0);
                }}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300"
                title="Reset to Turn 1"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setTurnIndex((i) => Math.max(0, i - 1));
                }}
                disabled={turnIndex === 0}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
                title="Previous Turn"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  if (telemetry.timeline.length <= 1) return;
                  if (safeTurnIndex >= telemetry.timeline.length - 1 && !isPlaying) {
                    setTurnIndex(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                disabled={telemetry.timeline.length <= 1}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {telemetry.timeline.length <= 1 ? 'Single Turn' : isPlaying ? 'Pause' : 'Play Replay'}
                </span>
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setTurnIndex((i) => Math.min(telemetry.timeline.length - 1, i + 1));
                }}
                disabled={safeTurnIndex >= telemetry.timeline.length - 1}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-slate-300 disabled:opacity-40"
                title="Next Turn"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-w-[180px] flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={Math.max(0, telemetry.timeline.length - 1)}
                value={safeTurnIndex}
                onChange={(e) => {
                  setIsPlaying(false);
                  setTurnIndex(Number(e.target.value));
                }}
                className="w-full accent-amber-500 cursor-pointer"
                aria-label="Turn scrubber"
              />
            </div>

            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
              {[0.5, 1, 2, 4].map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                    speed === s ? 'bg-amber-500 text-black font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Turn Action Log & Unit Inspector (4 cols) */}
        <div className="lg:col-span-4 bg-[#11141D] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-amber-200">
              Turn {currentFrame.turn} Combat Actions
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {currentFrame.actions.map((act, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-slate-100">{act.actor}</span>
                    <span className="text-amber-400">{act.action_type}</span>
                  </div>
                  <div className="text-slate-400">
                    {act.action_type === 'MOVE' && act.details.from && act.details.to && (
                      <span>
                        Repositioned ({act.details.from.x},{act.details.from.y}) to ({act.details.to.x},{act.details.to.y})
                      </span>
                    )}
                    {act.action_type === 'BASIC_ATTACK' && (
                      <span>
                        Struck {act.details.target} for {act.details.damage} damage
                        {act.details.is_critical ? ' (Critical)' : ''}
                      </span>
                    )}
                    {act.action_type === 'SKILL_ATTACK' && (
                      <span>
                        Cast {act.details.skill_name} on {act.details.targets?.join(', ')} for {act.details.damage} damage
                        {act.details.is_critical ? ' (Critical)' : ''}
                      </span>
                    )}
                    {act.action_type === 'SKILL_HEAL' && (
                      <span>
                        Cast {act.details.skill_name} restoring {act.details.heal} HP to {act.details.targets?.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800">
            <h3 className="text-sm font-semibold text-slate-200">End-of-Turn Board State</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono text-left">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-800">
                    <th className="py-1.5 pr-2">Unit</th>
                    <th className="py-1.5 pr-2">Pos</th>
                    <th className="py-1.5 pr-2">HP</th>
                    <th className="py-1.5 text-right">CD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {currentFrame.board_state.map((u) => (
                    <tr key={u.unit_id} className={!u.is_alive ? 'opacity-40' : ''}>
                      <td className="py-1.5 pr-2 text-slate-200 truncate max-w-[120px]">{u.name}</td>
                      <td className="py-1.5 pr-2 text-slate-400">
                        {u.position.x},{u.position.y}
                      </td>
                      <td className="py-1.5 pr-2 text-slate-200">
                        {u.hp}/{u.max_hp}
                      </td>
                      <td className="py-1.5 text-right text-amber-400">{u.skill_cooldown}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* JSON Telemetry Importer Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#11141D] border border-amber-500/30 rounded-2xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-amber-100">
                Load MatchTelemetry JSON
              </h3>
              <button
                onClick={() => setIsImportOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
              <span>Paste JSON matching MatchTelemetry schema or upload a .json file.</span>
              <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer font-semibold whitespace-nowrap">
                Choose File
                <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            {importError && (
              <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            <textarea
              value={rawJsonInput}
              onChange={(e) => setRawJsonInput(e.target.value)}
              rows={12}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setIsImportOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleImportJson}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Validate and Load</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
