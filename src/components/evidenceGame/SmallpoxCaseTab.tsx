import React, { useState } from 'react';
import {
  FileText,
  Scale,
  AlertTriangle,
  GraduationCap,
  PenLine,
  PlusCircle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react';
import { HypothesisNode } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';
import { EvidenceAiAnalysis, geminiGameService } from '../../services/geminiService';

type DossierTab = 'summary' | 'evidence' | 'contradictions' | 'experts' | 'analysis';

interface SmallpoxCaseTabProps {
  onAddToEvidenceBoard?: (node: HypothesisNode) => void;
  appliedTruthLayerIds?: string[];
  onDeployToSovereignEarth?: (recordId: string) => void;
}

const EVIDENCE_POINTS = [
  {
    label: 'Epidemics arrived ~1520',
    status: 'DOCUMENTED' as const,
    note: 'Florentine Codex (Book XII) and early colonial annals record the 1520 huey zahuatl smallpox wave during the siege of Tenochtitlan.',
  },
  {
    label: 'Mass population decline',
    status: 'DOCUMENTED' as const,
    note: 'Multi-wave 16th-century epidemics (1520, 1545 cocoliztli, 1576) caused catastrophic demographic contraction across central Mexico.',
  },
  {
    label: 'Warfare and Indigenous alliances',
    status: 'DOCUMENTED' as const,
    note: 'Tlaxcalan, Texcocan, and Huexotzinco armies supplied decisive infantry, intelligence, and siege logistics alongside Spanish forces.',
  },
  {
    label: 'Not the only factor',
    status: 'DISPUTED' as const,
    note: 'Historians weigh differing shares of causality among pathogen shock, tributary fragmentation, and Spanish-allied military campaigns.',
  },
  {
    label: 'Exact population numbers',
    status: 'DISPUTED' as const,
    note: 'Pre-1519 Basin of Mexico and wider Mesoamerican population estimates vary widely (e.g., 10M–25M depending on tributary multiplier models).',
  },
  {
    label: 'Complete collapse solely from disease',
    status: 'UNSUPPORTED' as const,
    note: 'Mono-causal disease determinism ignores documented political alliances, naval brigantine blockades, famine, and forced labor disruption.',
  },
];

export const SmallpoxCaseTab: React.FC<SmallpoxCaseTabProps> = ({
  onAddToEvidenceBoard,
  appliedTruthLayerIds = [],
  onDeployToSovereignEarth,
}) => {
  const isBridged = appliedTruthLayerIds.includes('tl_meso_smallpox_1520');
  const [activeTab, setActiveTab] = useState<DossierTab>('summary');
  const [playerNotes, setPlayerNotes] = useState<string>(
    'Most credible evidence supports a combination of disease, warfare, political fragmentation, and alliance dynamics — not a single cause.'
  );
  const [pinned, setPinned] = useState(false);
  const [aiBrief, setAiBrief] = useState<EvidenceAiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleAiCrossExamine = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await geminiGameService.analyzeEvidence({
        contextType: 'evidence_verdict',
        subject: 'Smallpox & Mesoamerica (~1520 CE)',
        summary: playerNotes,
        items: EVIDENCE_POINTS.map((p) => `[${p.status}] ${p.label}: ${p.note}`),
      });
      setAiBrief(res);
      soundFx.playPowerup();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI forensic brief unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  const handlePinToBoard = () => {
    const newNode: HypothesisNode = {
      id: `smallpox_${Date.now()}`,
      title: 'Mesoamerica ~1520 Multi-Causal Collapse',
      type: 'Evidence',
      x: 420,
      y: 190,
      description: playerNotes.slice(0, 120),
    };
    onAddToEvidenceBoard?.(newNode);
    setPinned(true);
    soundFx.playNimbusPointDing();
    mcpService.addPoints(25, 'Pinned Smallpox & Mesoamerica Case to Hypothesis Board');
  };

  const statusBadge = (status: 'DOCUMENTED' | 'DISPUTED' | 'UNSUPPORTED') => {
    if (status === 'DOCUMENTED') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          Documented
        </span>
      );
    }
    if (status === 'DISPUTED') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-amber-300">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          Disputed
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-rose-300">
        <span className="w-2 h-2 rounded-full bg-rose-400" />
        Unsupported
      </span>
    );
  };

  const tabs: Array<{ id: DossierTab; label: string; icon: React.ReactNode }> = [
    { id: 'summary', label: 'Summary', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'evidence', label: 'Evidence', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
    { id: 'contradictions', label: 'Contradictions', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    { id: 'experts', label: 'Experts', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'analysis', label: 'My Analysis', icon: <PenLine className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Multi-Tab Bar */}
      <div className="bg-[#11141D] border border-amber-500/30 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-amber-400">
              TruthLayer Dossier · tl_meso_smallpox_1520 · Provenance: Verified
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-amber-100">
              Investigation: Smallpox &amp; Mesoamerica
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleAiCrossExamine}
              disabled={aiLoading}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>{aiLoading ? 'Cross-Examining...' : 'AI Forensic Brief'}</span>
            </button>

            {onDeployToSovereignEarth && (
              <button
                onClick={() => onDeployToSovereignEarth('tl_meso_smallpox_1520')}
                disabled={isBridged}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-colors ${
                  isBridged
                    ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-black'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{isBridged ? 'Bridged to Nexus' : 'Bridge Evidence to Nexus'}</span>
              </button>
            )}

            <button
              onClick={handlePinToBoard}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap transition-colors ${
                pinned
                  ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-200'
                  : 'bg-amber-500 hover:bg-amber-400 text-black'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>{pinned ? 'Pinned to Evidence Board' : 'Add to Evidence Board'}</span>
            </button>
          </div>
        </div>

        {(aiBrief || aiError) && (
          <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/35 text-xs space-y-1.5">
            {aiError && <p className="text-amber-300">{aiError}</p>}
            {aiBrief && (
              <>
                <div className="flex justify-between font-mono text-[11px] text-indigo-300">
                  <span>Gemini 4 AI Commentary ({aiBrief.verdictCategory})</span>
                  <span>Confidence: {aiBrief.confidenceScore}%</span>
                </div>
                <p className="text-slate-200 leading-relaxed">{aiBrief.analysis}</p>
                <p className="text-amber-300 text-[11px]">Next Inquiry: {aiBrief.nextQuestion}</p>
              </>
            )}
          </div>
        )}

        {/* 5 Dossier Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                activeTab === t.id
                  ? 'bg-amber-500 text-black font-bold'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Visual Frame (6 cols) */}
        <div className="lg:col-span-6 bg-[#0B0E16] border border-amber-500/25 rounded-2xl overflow-hidden flex flex-col justify-between">
          <div className="relative h-72 sm:h-80 overflow-hidden">
            <img
              src="/assets/aistudio/Illuminati__The_Evidence_Game_1__969630b4.png"
              alt="Mesoamerican Historical Investigation Dossier"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E16] via-[#0B0E16]/35 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 space-y-1">
              <div className="text-xs font-mono text-amber-300">Central Inquiry · c. 1519–1545 CE</div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                "Was smallpox the primary cause of the demise of Mesoamerican civilizations?"
              </h3>
            </div>
          </div>

          <div className="p-5 border-t border-slate-800 bg-slate-950/60 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300 font-semibold">
              <Scale className="w-4 h-4" />
              <span>Current Analytical Synthesis</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{playerNotes}</p>
          </div>
        </div>

        {/* Right Interactive Tab Panel (6 cols) */}
        <div className="lg:col-span-6 bg-[#11141D] border border-slate-800 rounded-2xl p-6 space-y-4">
          {activeTab === 'summary' && (
            <div className="space-y-4">
              <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
                Evidence Summary Classification
              </div>
              <div className="space-y-2.5">
                {EVIDENCE_POINTS.map((item) => (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <span className="text-sm font-medium text-slate-100">{item.label}</span>
                    {statusBadge(item.status)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'evidence' && (
            <div className="space-y-3">
              <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
                Primary &amp; Archaeological Record Details
              </div>
              {EVIDENCE_POINTS.filter((e) => e.status === 'DOCUMENTED').map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-emerald-200">{item.label}</span>
                    {statusBadge(item.status)}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.note}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'contradictions' && (
            <div className="space-y-3">
              <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
                Disputed Bounds &amp; Unsupported Simplifications
              </div>
              {EVIDENCE_POINTS.filter((e) => e.status !== 'DOCUMENTED').map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">{item.label}</span>
                    {statusBadge(item.status)}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.note}</p>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'experts' && (
            <div className="space-y-3">
              <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
                Scholarly &amp; Epidemiological Perspectives
              </div>
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="text-xs font-bold text-amber-200">
                  Florentine Codex / Sahagun &amp; Nahuatl Scribes (16th c.)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Describes simultaneous devastation of smallpox pustules, disruption of food harvests during the 70-day Tenochtitlan siege, and inter-city military coalitions.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="text-xs font-bold text-amber-200">
                  Modern Bioarchaeology &amp; Paleodemography (Acuna-Soto, Restall, Hassig)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Distinguishes the 1520 smallpox wave from later 1545 hemorrhagic cocoliztli outbreaks and highlights how tributary empire politics fractured prior to European arrival.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>
                  Methodological rule: Avoid single-cause oversimplifications when primary chronicles attest interacting biological, military, and ecological pressures.
                </span>
              </div>
            </div>
          )}

          {activeTab === 'analysis' && (
            <div className="space-y-4">
              <div className="text-xs font-mono uppercase text-amber-400 font-semibold">
                Investigator Working Assessment
              </div>
              <p className="text-xs text-slate-400">
                Draft your synthesis below and click &ldquo;Add to Evidence Board&rdquo; to pin this case study onto the Hypothesis Map.
              </p>
              <textarea
                value={playerNotes}
                onChange={(e) => setPlayerNotes(e.target.value)}
                rows={6}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-xs text-slate-100 leading-relaxed focus:outline-none focus:border-amber-500"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
