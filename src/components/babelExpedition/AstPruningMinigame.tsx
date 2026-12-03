import React, { useEffect, useMemo, useState } from 'react';
import { GitBranch, Scissors, CheckCircle2, RotateCcw, AlertTriangle } from 'lucide-react';
import { AstPuzzleScenario, AstTreeNode } from './types';
import { AST_SCENARIOS } from './babelData';
import { soundFx } from '../../services/audioSynth';

interface AstPruningMinigameProps {
  scenario?: AstPuzzleScenario;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const AstPruningMinigame: React.FC<AstPruningMinigameProps> = ({
  scenario = AST_SCENARIOS[0],
  onSuccess,
  onCancel,
}) => {
  const [prunedIds, setPrunedIds] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSolved, setIsSolved] = useState(false);

  useEffect(() => {
    setPrunedIds([]);
    setStatusMessage(null);
    setIsSolved(false);
  }, [scenario.id]);

  // Determine effective pruned nodes (if parent is pruned, descendants are disconnected too)
  const effectivePrunedSet = useMemo(() => {
    const set = new Set<string>(prunedIds);
    let added = true;
    while (added) {
      added = false;
      for (const node of scenario.nodes) {
        if (node.parentId && set.has(node.parentId) && !set.has(node.id)) {
          set.add(node.id);
          added = true;
        }
      }
    }
    return set;
  }, [prunedIds, scenario.nodes]);

  const metrics = useMemo(() => {
    const activeHooks = scenario.nodes.filter(
      (n) => n.kind === 'syndicate_hook' && !effectivePrunedSet.has(n.id)
    ).length;
    const validKept = scenario.nodes.filter(
      (n) => (n.kind === 'root' || n.kind === 'syntax_valid' || n.kind === 'leaf_data') && !effectivePrunedSet.has(n.id)
    ).length;
    const totalValid = scenario.nodes.filter(
      (n) => n.kind === 'root' || n.kind === 'syntax_valid' || n.kind === 'leaf_data'
    ).length;

    return {
      activeHooks,
      semanticIntegrity: Math.round((validKept / Math.max(1, totalValid)) * 100),
      cutsUsed: prunedIds.length,
    };
  }, [scenario.nodes, effectivePrunedSet, prunedIds.length]);

  const toggleNodePrune = (node: AstTreeNode) => {
    if (node.kind === 'root' || isSolved) return;
    setStatusMessage(null);

    if (prunedIds.includes(node.id)) {
      setPrunedIds((prev) => prev.filter((id) => id !== node.id));
      soundFx.playLaser(420);
      return;
    }

    if (prunedIds.length >= scenario.pruneBudget) {
      setStatusMessage(`Prune budget exhausted (${scenario.pruneBudget} cuts max). Restore a node first.`);
      return;
    }

    setPrunedIds((prev) => [...prev, node.id]);
    soundFx.playLaser(680);
  };

  const handleVerifyTree = () => {
    if (metrics.activeHooks > 0) {
      setStatusMessage(`Syndicate surveillance still active: ${metrics.activeHooks} hook(s) remain connected.`);
      soundFx.playExplosion(false);
      return;
    }
    if (metrics.semanticIntegrity < 100) {
      setStatusMessage('Semantic root integrity compromised. Do not sever legitimate syntax or leaf nodes.');
      soundFx.playExplosion(false);
      return;
    }

    setIsSolved(true);
    setStatusMessage('Tree-LSTM Verification Passed: All Syndicate hooks pruned at 100% semantic integrity.');
    soundFx.playPowerup();
    onSuccess?.();
  };

  const handleReset = () => {
    setPrunedIds([]);
    setStatusMessage(null);
    setIsSolved(false);
  };

  return (
    <div className="bg-[#0D111A] border border-amber-500/30 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <GitBranch className="w-4 h-4" />
            <span>AST Pruning · Tree-LSTM Parser</span>
          </div>
          <h3 className="font-display text-lg font-bold text-slate-100 mt-0.5">
            {scenario.title}
          </h3>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div>
            <span className="text-slate-400">Cuts: </span>
            <span className="text-amber-300 font-bold">
              {metrics.cutsUsed}/{scenario.pruneBudget}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Hooks Left: </span>
            <span className={metrics.activeHooks === 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
              {metrics.activeHooks}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Integrity: </span>
            <span className={metrics.semanticIntegrity === 100 ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
              {metrics.semanticIntegrity}%
            </span>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-300">{scenario.description}</p>

      {/* Interactive SVG + Node Tree Canvas */}
      <div className="relative bg-[#07090E] border border-slate-800 rounded-xl h-72 overflow-hidden">
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {scenario.nodes.map((node) => {
            if (!node.parentId) return null;
            const parent = scenario.nodes.find((p) => p.id === node.parentId);
            if (!parent) return null;
            const isCut = effectivePrunedSet.has(node.id);
            return (
              <line
                key={`${parent.id}-${node.id}`}
                x1={`${parent.x}%`}
                y1={`${parent.y + 5}%`}
                x2={`${node.x}%`}
                y2={`${node.y}%`}
                stroke={isCut ? '#334155' : node.kind === 'syndicate_hook' ? '#F43F5E' : '#F59E0B'}
                strokeWidth={isCut ? 1.5 : 2}
                strokeDasharray={isCut ? '4 4' : undefined}
              />
            );
          })}
        </svg>

        {scenario.nodes.map((node) => {
          const isPruned = effectivePrunedSet.has(node.id);
          const isDirectlyCut = prunedIds.includes(node.id);
          const isHook = node.kind === 'syndicate_hook';
          const isRoot = node.kind === 'root';

          return (
            <button
              key={node.id}
              onClick={() => toggleNodePrune(node)}
              disabled={isRoot}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1.5 rounded-lg border text-left transition-all ${
                isPruned
                  ? 'bg-slate-900/50 border-slate-700 text-slate-500 opacity-45 line-through'
                  : isHook
                  ? 'bg-rose-950/80 border-rose-500 text-rose-100 hover:bg-rose-900/80'
                  : isRoot
                  ? 'bg-amber-500/20 border-amber-400 text-amber-100 cursor-default'
                  : 'bg-slate-900 border-amber-500/40 text-slate-100 hover:border-amber-400'
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-[10px]">
                {!isRoot && <Scissors className="w-3 h-3 shrink-0" />}
                <span className="font-semibold whitespace-nowrap">{node.label}</span>
              </div>
              <div className="font-mono text-[9px] text-slate-400 whitespace-nowrap">
                {node.token} {isDirectlyCut ? '(Pruned)' : ''}
              </div>
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            isSolved
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
          }`}
        >
          {isSolved ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={handleReset}
          className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Tree</span>
        </button>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Close
            </button>
          )}
          <button
            onClick={handleVerifyTree}
            disabled={isSolved}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-bold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSolved ? 'Bypass Verified' : 'Verify AST Prune'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
