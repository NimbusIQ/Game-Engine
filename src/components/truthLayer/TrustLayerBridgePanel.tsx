import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ArrowLeftRight,
  Lock,
  Sparkles,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  TRUTHLAYER_RECORDS,
  isTruthLayerBridgeEligible,
  verifyTruthLayerIntegrity,
} from '../../truthLayer/registry';
import { TruthLayerVerificationResult } from '../../truthLayer/types';
import { geminiGameService, TrustLayerTriageResult } from '../../services/geminiService';

interface TrustLayerBridgePanelProps {
  appliedIds: string[];
  campaignActive: boolean;
  onApplyPrecedent?: (recordId: string) => void;
  onInspectInArchives?: (recordId: string) => void;
}

export const TrustLayerBridgePanel: React.FC<TrustLayerBridgePanelProps> = ({
  appliedIds,
  campaignActive,
  onApplyPrecedent,
  onInspectInArchives,
}) => {
  const [integrityMap, setIntegrityMap] = useState<Record<string, TruthLayerVerificationResult>>({});
  const [filterMode, setFilterMode] = useState<'all' | 'approved' | 'blocked'>('all');

  // AI Epistemic Triage Sandbox State
  const [claimInput, setClaimInput] = useState(
    'The 1893 Chicago Fair buildings were permanent ancient masonry left by a lost civilization.'
  );
  const [sourceInput, setSourceInput] = useState('Anonymous video thread without architectural blueprints');
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageResult, setTriageResult] = useState<TrustLayerTriageResult | null>(null);

  useEffect(() => {
    verifyTruthLayerIntegrity().then((list) => {
      const next: Record<string, TruthLayerVerificationResult> = {};
      for (const item of list) next[item.id] = item;
      setIntegrityMap(next);
    });
  }, []);

  const records = TRUTHLAYER_RECORDS.filter((rec) => {
    const approved = isTruthLayerBridgeEligible(rec);
    if (filterMode === 'approved') return approved;
    if (filterMode === 'blocked') return !approved;
    return true;
  });

  const handleRunTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimInput.trim()) return;
    setTriageLoading(true);
    setTriageError(null);
    try {
      const res = await geminiGameService.triageTrustLayerClaim(claimInput, sourceInput);
      setTriageResult(res);
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'AI triage unavailable.');
    } finally {
      setTriageLoading(false);
    }
  };

  return (
    <div className="bg-[#0D111A] border border-emerald-500/35 rounded-2xl p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-300">
            <ArrowLeftRight className="w-4 h-4" />
            <span>Epistemic Trust Layer Bridge · TruthLayer ↔ Sovereign Earth</span>
          </div>
          <h3 className="font-display text-xl font-bold text-white">
            Verified Historical Precedents &amp; Provenance Gate
          </h3>
          <p className="text-xs text-slate-400 max-w-2xl">
            Only frozen records with verified or contested primary citations compile into Sovereign Earth. Unverified, unknown, or fictionalized narratives—and AI-generated commentary—are deterministically blocked.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0">
          {[
            { id: 'all' as const, label: `All (${TRUTHLAYER_RECORDS.length})` },
            {
              id: 'approved' as const,
              label: `Bridge Approved (${TRUTHLAYER_RECORDS.filter(isTruthLayerBridgeEligible).length})`,
            },
            {
              id: 'blocked' as const,
              label: `Gate Blocked (${TRUTHLAYER_RECORDS.filter((r) => !isTruthLayerBridgeEligible(r)).length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                filterMode === tab.id
                  ? 'bg-emerald-500 text-black font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Records Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[360px] overflow-y-auto pr-1">
        {records.map((rec) => {
          const eligible = isTruthLayerBridgeEligible(rec);
          const alreadyApplied = appliedIds.includes(rec.id);
          const integrity = integrityMap[rec.id];

          return (
            <div
              key={rec.id}
              className={`p-4 rounded-xl border flex flex-col justify-between space-y-3 ${
                eligible
                  ? 'bg-slate-950/80 border-emerald-500/30'
                  : 'bg-rose-950/15 border-rose-500/30'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-amber-300">{rec.category}</span>
                  <span
                    className={`px-2 py-0.5 rounded border uppercase ${
                      rec.provenance === 'verified'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : rec.provenance === 'contested'
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {rec.provenance}
                  </span>
                </div>

                <div className="text-sm font-bold text-white leading-snug">{rec.title}</div>
                <p className="text-xs text-slate-400 line-clamp-2">{rec.summary}</p>

                {integrity && (
                  <div className="text-[10px] font-mono text-slate-500 truncate">
                    SHA-256: {integrity.sha256.slice(0, 28)}...
                  </div>
                )}

                {rec.sovereignBridge ? (
                  <div className="p-2.5 rounded-lg bg-[#111726] border border-slate-800 text-[11px] space-y-0.5">
                    <div className="font-semibold text-emerald-300">
                      {rec.sovereignBridge.eventTitle}
                    </div>
                    <div className="text-slate-400">
                      Effects:{' '}
                      {[
                        ...Object.entries(rec.sovereignBridge.resourceDelta).map(([k, v]) => `${v > 0 ? `+${v}` : v} ${k}`),
                        ...Object.entries(rec.sovereignBridge.metricDelta).map(([k, v]) => `${v > 0 ? `+${v}` : v} ${k}`),
                      ].join(' · ')}
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>
                      {rec.provenance === 'fictionalized' || rec.provenance === 'unknown'
                        ? `Blocked by Epistemic Gate (${rec.provenance} provenance cannot alter simulation).`
                        : 'Archival reference only (no simulation modifier bound).'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                {onInspectInArchives && (
                  <button
                    onClick={() => onInspectInArchives(rec.id)}
                    className="text-xs text-amber-300 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Inspect Source</span>
                  </button>
                )}

                {eligible && onApplyPrecedent ? (
                  <button
                    onClick={() => onApplyPrecedent(rec.id)}
                    disabled={!campaignActive || alreadyApplied}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      alreadyApplied
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black'
                    }`}
                  >
                    {alreadyApplied ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Applied in Campaign</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Apply to Sovereign Earth</span>
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                    {eligible ? 'Ready' : 'Gate Restricted'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Epistemic Triage Sandbox */}
      <div className="p-4 rounded-xl bg-slate-950/90 border border-indigo-500/30 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-300 font-semibold">
            <Sparkles className="w-4 h-4" />
            <span>AI Epistemic Pre-Screen Sandbox (Gemini 4 · Non-Authoritative)</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            AI output is NEVER promoted to verified evidence
          </span>
        </div>

        <form onSubmit={handleRunTriage} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={claimInput}
            onChange={(e) => setClaimInput(e.target.value)}
            placeholder="Enter a historical claim to pre-screen..."
            className="md:col-span-5 px-3 py-2 rounded-lg bg-[#0B0E16] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
          />
          <input
            type="text"
            value={sourceInput}
            onChange={(e) => setSourceInput(e.target.value)}
            placeholder="Proposed primary archive or source..."
            className="md:col-span-4 px-3 py-2 rounded-lg bg-[#0B0E16] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
          />
          <button
            type="submit"
            disabled={triageLoading}
            className="md:col-span-3 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap"
          >
            {triageLoading ? 'Pre-Screening...' : 'Run Epistemic Triage'}
          </button>
        </form>

        {triageError && (
          <div className="text-xs text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{triageError}</span>
          </div>
        )}

        {triageResult && (
          <div className="p-3.5 rounded-xl bg-[#111522] border border-indigo-500/30 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-amber-300 uppercase">
                AI Triage: {triageResult.aiTriageStatus}
              </span>
              <span className="text-rose-300">
                Bridge Access: BLOCKED (Primary Archive Review Required)
              </span>
            </div>
            <p className="text-slate-200 leading-relaxed">{triageResult.epistemicSummary}</p>
            {triageResult.requiredPrimaryEvidence.length > 0 && (
              <div className="text-[11px] text-slate-400">
                <span className="text-slate-300 font-semibold">Required Primary Evidence: </span>
                {triageResult.requiredPrimaryEvidence.join(' · ')}
              </div>
            )}
            <div className="text-[10px] font-mono text-indigo-300">{triageResult.notice}</div>
          </div>
        )}
      </div>
    </div>
  );
};
