import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Building2,
  Church,
  Eye,
  Users,
  Compass,
  Swords,
  Atom,
  Palette,
  ShieldCheck,
  PlusCircle,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react';
import {
  ARCHIVE_CATEGORIES,
  TRUTHLAYER_RECORDS,
  isTruthLayerBridgeEligible,
  verifyTruthLayerIntegrity,
} from '../../truthLayer/registry';
import { ArchiveCategory, TruthLayerVerificationResult } from '../../truthLayer/types';
import { HypothesisNode } from './types';
import { soundFx } from '../../services/audioSynth';
import { EvidenceAiAnalysis, geminiGameService } from '../../services/geminiService';

interface ArchivesBrowserTabProps {
  initialRecordId?: string;
  appliedTruthLayerIds?: string[];
  onPinToBoard?: (node: HypothesisNode) => void;
  onDeployToSovereignEarth?: (recordId: string) => void;
}

const CATEGORY_ICONS: Record<ArchiveCategory, React.ReactNode> = {
  Architecture: <Building2 className="w-4 h-4" />,
  Religion: <Church className="w-4 h-4" />,
  'Secret Societies': <Eye className="w-4 h-4" />,
  'Population & Census': <Users className="w-4 h-4" />,
  Migration: <Compass className="w-4 h-4" />,
  'War & Empires': <Swords className="w-4 h-4" />,
  'Science & Technology': <Atom className="w-4 h-4" />,
  'Art & Symbolism': <Palette className="w-4 h-4" />,
};

export const ArchivesBrowserTab: React.FC<ArchivesBrowserTabProps> = ({
  initialRecordId,
  appliedTruthLayerIds = [],
  onPinToBoard,
  onDeployToSovereignEarth,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ArchiveCategory | 'ALL'>('ALL');
  const [selectedRecordId, setSelectedRecordId] = useState<string>(
    initialRecordId || TRUTHLAYER_RECORDS[0].id
  );
  const [integrityMap, setIntegrityMap] = useState<Record<string, TruthLayerVerificationResult>>({});
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});
  const [aiAnalysis, setAiAnalysis] = useState<EvidenceAiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRecordId) {
      setSelectedRecordId(initialRecordId);
    }
  }, [initialRecordId]);

  useEffect(() => {
    setAiAnalysis(null);
    setAiError(null);
  }, [selectedRecordId]);

  useEffect(() => {
    verifyTruthLayerIntegrity().then((list) => {
      const map: Record<string, TruthLayerVerificationResult> = {};
      for (const item of list) map[item.id] = item;
      setIntegrityMap(map);
    });
  }, []);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TRUTHLAYER_RECORDS.filter((rec) => {
      const catMatch = selectedCategory === 'ALL' || rec.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.publisher.toLowerCase().includes(q) ||
        rec.archiveReference.toLowerCase().includes(q) ||
        rec.claims.some((c) => c.statement.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory]);

  const activeRecord =
    filteredRecords.find((r) => r.id === selectedRecordId) ||
    filteredRecords[0] ||
    TRUTHLAYER_RECORDS[0];

  const activeIntegrity = integrityMap[activeRecord.id];

  const handlePin = () => {
    onPinToBoard?.({
      id: `arch_${activeRecord.id}_${Date.now()}`,
      title: activeRecord.title.slice(0, 48),
      type: 'Evidence',
      x: 260,
      y: 220,
      description: `${activeRecord.archiveReference} (${activeRecord.provenance})`,
    });
    setPinnedIds((prev) => ({ ...prev, [activeRecord.id]: true }));
    soundFx.playPowerup();
  };

  const handleCrossExamine = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await geminiGameService.analyzeEvidence({
        contextType: 'evidence_verdict',
        subject: activeRecord.title,
        summary: `${activeRecord.summary} (Provenance: ${activeRecord.provenance}, Archive: ${activeRecord.archiveReference})`,
        items: activeRecord.claims.map((c) => `[${c.status}] ${c.statement}`),
      });
      setAiAnalysis(res);
      soundFx.playPowerup();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI cross-examination unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Grand Library Hero matching uploaded artwork */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/35 bg-[#0A0D14]">
        <img
          src="/assets/aistudio/Illuminati__The_Evidence_Game_1__969630b4.png"
          alt="The Archives Primary Sources"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090B10]/95 via-[#090B10]/80 to-[#090B10]/70 pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-mono text-amber-300">
              TruthLayer Immutable Registry · SHA-256 Verified Provenance
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-amber-100">
              The Archives
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Primary sources at your fingertips. A civilization that questions, learns — inspect immutable archive records, license provenance, and verified SHA-256 digests.
            </p>
          </div>

          <div className="text-right hidden sm:block shrink-0 border-l border-amber-500/30 pl-5">
            <div className="font-display text-sm font-bold text-amber-200 tracking-wider uppercase">
              Truth Requires Evidence
            </div>
            <div className="text-xs text-slate-400 mt-1">
              AI prose excluded from primary records
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Sidebar Search + 8 Categories (4 cols) vs Record Dossier (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 space-y-5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Archives..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>

          {/* 8 Primary Categories */}
          <div className="space-y-1.5">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500 text-black font-bold'
                  : 'bg-slate-950/70 text-slate-300 hover:bg-slate-900 border border-slate-800/80'
              }`}
            >
              <span>All Primary Categories</span>
              <span className="font-mono text-[11px]">{TRUTHLAYER_RECORDS.length}</span>
            </button>

            {ARCHIVE_CATEGORIES.map((category) => {
              const count = TRUTHLAYER_RECORDS.filter((r) => r.category === category).length;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors ${
                    selectedCategory === category
                      ? 'bg-amber-500 text-black font-bold'
                      : 'bg-slate-950/70 text-slate-300 hover:bg-slate-900 border border-slate-800/80'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={selectedCategory === category ? 'text-black' : 'text-amber-400'}>
                      {CATEGORY_ICONS[category]}
                    </span>
                    <span>{category}</span>
                  </span>
                  <span className="font-mono text-[11px]">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Filtered Record Selector */}
          <div className="space-y-2 pt-3 border-t border-slate-800">
            <div className="text-[11px] font-mono uppercase text-slate-400">
              Matching Records ({filteredRecords.length})
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {filteredRecords.map((rec) => (
                <button
                  key={rec.id}
                  onClick={() => setSelectedRecordId(rec.id)}
                  className={`w-full p-2.5 rounded-xl border text-left transition-colors ${
                    activeRecord.id === rec.id
                      ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="text-xs font-bold leading-snug">{rec.title}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-1">
                    {rec.eraLabel} · {rec.provenance}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 8 Cols: Active Primary Source Dossier */}
        <div className="lg:col-span-8 bg-[#11141D] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-amber-400">{activeRecord.category}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    activeRecord.provenance === 'verified' ? 'text-emerald-400' : 'text-amber-300'
                  }
                >
                  Provenance: {activeRecord.provenance}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-400">{activeRecord.sourceDate}</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-white">{activeRecord.title}</h3>
            </div>

            <button
              onClick={handlePin}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                pinnedIds[activeRecord.id]
                  ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200'
                  : 'bg-amber-500 hover:bg-amber-400 text-black'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{pinnedIds[activeRecord.id] ? 'Pinned' : 'Pin to Evidence Board'}</span>
            </button>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{activeRecord.summary}</p>

          {/* TruthLayer Provenance & SHA-256 Block */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono bg-slate-950/80 border border-slate-800 rounded-xl p-4">
            <div>
              <span className="text-slate-500 block">Publisher / Repository</span>
              <span className="text-slate-200">{activeRecord.publisher}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Archive Reference</span>
              <span className="text-amber-300">{activeRecord.archiveReference}</span>
            </div>
            <div>
              <span className="text-slate-500 block">License &amp; Retrieval</span>
              <span className="text-slate-300">
                {activeRecord.license} ({activeRecord.retrievedAt.slice(0, 10)})
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">SHA-256 Content Digest</span>
              <span className="text-emerald-400 flex items-center gap-1 truncate" title={activeIntegrity?.sha256}>
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                {activeIntegrity ? `${activeIntegrity.sha256.slice(0, 26)}...` : 'Computing...'}
              </span>
            </div>
          </div>

          {/* Claim-to-Evidence Links */}
          <div className="space-y-2.5">
            <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
              Claim-to-Evidence Verification ({activeRecord.claims.length})
            </div>
            {activeRecord.claims.map((claim) => (
              <div
                key={claim.claimId}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{claim.statement}</span>
                  <span
                    className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded border ${
                      claim.status === 'documented'
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                        : claim.status === 'disputed'
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                        : claim.status === 'symbolic'
                        ? 'bg-sky-500/15 border-sky-500/35 text-sky-300'
                        : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                    }`}
                  >
                    {claim.status}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{claim.sourceExcerpt}</p>
              </div>
            ))}
          </div>

          {activeRecord.sovereignBridge && isTruthLayerBridgeEligible(activeRecord) ? (
            <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-mono text-emerald-300 font-semibold">
                  Trust Layer Bridge · Approved for Sovereign Earth
                </div>
                <div className="text-xs text-slate-200 font-semibold">
                  {activeRecord.sovereignBridge.eventTitle}
                </div>
                <p className="text-xs text-slate-400">{activeRecord.sovereignBridge.eventSummary}</p>
              </div>
              {onDeployToSovereignEarth && (
                <button
                  onClick={() => onDeployToSovereignEarth(activeRecord.id)}
                  disabled={appliedTruthLayerIds.includes(activeRecord.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    appliedTruthLayerIds.includes(activeRecord.id)
                      ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>
                    {appliedTruthLayerIds.includes(activeRecord.id)
                      ? 'Active in Sovereign Earth'
                      : 'Deploy to Sovereign Earth'}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
              Trust Layer Gate Status:{' '}
              <span className="font-mono text-amber-300">{activeRecord.provenance}</span> —{' '}
              {activeRecord.provenance === 'fictionalized' || activeRecord.provenance === 'unknown'
                ? 'Blocked from modifying Sovereign Earth simulation state.'
                : 'Archival reference only.'}
            </div>
          )}

          {/* Gemini 4 AI Forensic Cross-Examiner (Strictly Non-Evidence Commentary) */}
          <div className="p-4 rounded-xl bg-indigo-950/25 border border-indigo-500/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono text-indigo-300 font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Gemini 4 Forensic Cross-Examiner</span>
              </div>
              <button
                onClick={handleCrossExamine}
                disabled={aiLoading}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap"
              >
                {aiLoading ? 'Examining...' : 'Analyze Record Provenance'}
              </button>
            </div>
            {aiError && <p className="text-xs text-amber-300">{aiError}</p>}
            {aiAnalysis && (
              <div className="space-y-1.5 text-xs border-t border-indigo-500/20 pt-2.5">
                <div className="flex justify-between font-mono text-[11px] text-indigo-300">
                  <span>Suggested Framing: {aiAnalysis.verdictCategory}</span>
                  <span>Confidence: {aiAnalysis.confidenceScore}%</span>
                </div>
                <p className="text-slate-200 leading-relaxed">{aiAnalysis.analysis}</p>
                <p className="text-amber-300/90 text-[11px]">
                  Next Investigative Question: {aiAnalysis.nextQuestion}
                </p>
                <div className="text-[10px] font-mono text-slate-400">
                  Note: AI analysis is commentary only and never alters immutable TruthLayer provenance.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
