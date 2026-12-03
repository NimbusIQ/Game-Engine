import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Globe,
  Save,
  RotateCcw,
  Sparkles,
  Download,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Send,
  Layers,
  Code2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { mcpService } from '../services/mcpHandshakeService';
import { geminiGameService } from '../services/geminiService';
import { NimbusSiteProfile } from '../types/game';
import { TRUTHLAYER_RECORDS, verifyTruthLayerIntegrity } from '../truthLayer/registry';
import { CAMPAIGN_SCENARIOS } from '../game/engine';
import { TruthLayerVerificationResult } from '../truthLayer/types';

interface NimbusStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ALL_CORRIDORS = [
  'Before 1492',
  'Orders & Empires',
  'Atlantic Files',
  'Architecture Files',
  'Modern Shadows',
  'Sovereign Earth // Nexus',
];

export const NimbusStudioModal: React.FC<NimbusStudioModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'data' | 'export'>('profile');
  const [draft, setDraft] = useState<NimbusSiteProfile>(() => mcpService.getNimbusProfile());
  const [integrityMap, setIntegrityMap] = useState<Record<string, TruthLayerVerificationResult>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'json' | 'html' | null>(null);

  // Gemini 4 Editorial Draft state
  const [focusGoal, setFocusGoal] = useState(
    'Showcase NIMBUS iQ AI as an evidence-driven historical archive and deterministic civilization simulator.'
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiFeaturedNote, setAiFeaturedNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(mcpService.getNimbusProfile());
    verifyTruthLayerIntegrity().then((list) => {
      const next: Record<string, TruthLayerVerificationResult> = {};
      for (const item of list) next[item.id] = item;
      setIntegrityMap(next);
    });
  }, [isOpen]);

  const exportBundle = useMemo(() => {
    const selectedRecords = TRUTHLAYER_RECORDS.filter((r) =>
      draft.publishedTruthLayerIds.includes(r.id)
    ).map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      provenance: r.provenance,
      eraLabel: r.eraLabel,
      archiveReference: r.archiveReference,
      sha256: integrityMap[r.id]?.sha256 || null,
      summary: r.summary,
      sovereignBridgeEvent: r.sovereignBridge?.eventTitle || null,
    }));

    const selectedScenarios = Object.values(CAMPAIGN_SCENARIOS).filter((s) =>
      draft.publishedScenarioIds.includes(s.id)
    );

    return {
      schema: 'nimbusiq.portal.bundle.v1',
      exportedAt: new Date().toISOString(),
      site: {
        domain: draft.domain,
        brandName: draft.brandName,
        iamAccount: draft.iamAccount,
        heroHeadline: draft.heroHeadline,
        tagline: draft.tagline,
        quote: draft.quote,
        missionSummary: draft.missionSummary,
        seoDescription: draft.seoDescription,
      },
      corridors: draft.activeCorridors,
      sovereignEarthScenarios: selectedScenarios,
      truthLayerCatalog: selectedRecords,
      mcpGateway: {
        protocolVersion: mcpService.getState().protocolVersion,
        nimbusPoints: mcpService.getState().nimbusPoints,
        tools: mcpService.getState().availableTools.map((t) => t.name),
      },
    };
  }, [draft, integrityMap]);

  const htmlEmbedSnippet = useMemo(() => {
    const safeTitle = draft.brandName.replace(/</g, '&lt;');
    const safeHeadline = draft.heroHeadline.replace(/</g, '&lt;');
    const safeTagline = draft.tagline.replace(/</g, '&lt;');
    const safeMission = draft.missionSummary.replace(/</g, '&lt;');
    const safeQuote = draft.quote.replace(/</g, '&lt;');

    return `<section id="nimbus-iq-studio" data-domain="${draft.domain}">
  <header>
    <p>${safeTitle}</p>
    <h1>${safeHeadline}</h1>
    <p>${safeTagline}</p>
  </header>
  <p>${safeMission}</p>
  <blockquote>${safeQuote}</blockquote>
  <ul>
    ${draft.activeCorridors.map((c) => `<li>${c}</li>`).join('\n    ')}
  </ul>
  <small>Verified TruthLayer Records: ${draft.publishedTruthLayerIds.length} · Endpoint: ${draft.iamAccount}</small>
</section>`;
  }, [draft]);

  if (!isOpen) return null;

  const toggleItem = (
    listKey: 'activeCorridors' | 'publishedTruthLayerIds' | 'publishedScenarioIds',
    id: string
  ) => {
    setDraft((prev) => {
      const current = prev[listKey];
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      return { ...prev, [listKey]: next };
    });
  };

  const handleSaveAndSync = async () => {
    const saved = mcpService.updateNimbusProfile(draft);
    await mcpService.syncToManusIam();
    mcpService.addPoints(20, `Updated ${saved.brandName} portal & TruthLayer bundle`);
    setDraft(saved);
    setStatusMsg(`Saved & synced ${saved.brandName} configuration to ${saved.iamAccount}.`);
    confetti({ particleCount: 30, spread: 55, origin: { y: 0.7 } });
  };

  const handleResetFromData = () => {
    const fresh = mcpService.resetNimbusProfileFromStudioData();
    setDraft(fresh);
    setAiFeaturedNote(null);
    setStatusMsg('Re-hydrated NIMBUS iQ AI profile directly from live studio data.');
  };

  const handleGeminiDraft = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const selectedRecords = TRUTHLAYER_RECORDS.filter((r) =>
        draft.publishedTruthLayerIds.includes(r.id)
      ).map((r) => ({
        id: r.id,
        title: r.title,
        provenance: r.provenance,
        eraLabel: r.eraLabel,
      }));
      const res = await geminiGameService.draftNimbusProfile({
        profile: draft,
        selectedRecords,
        focusGoal,
      });
      setDraft((prev) => ({
        ...prev,
        heroHeadline: res.heroHeadline,
        tagline: res.tagline,
        missionSummary: res.missionSummary,
        seoDescription: res.seoDescription,
      }));
      setAiFeaturedNote(res.featuredSectionNote);
      setStatusMsg(
        `Gemini 4 (${res.model}) generated updated ${draft.brandName} draft copy. Review and click Save & Sync.`
      );
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to draft copy with Gemini 4.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopy = async (kind: 'json' | 'html') => {
    const text = kind === 'json' ? JSON.stringify(exportBundle, null, 2) : htmlEmbedSnippet;
    await navigator.clipboard.writeText(text);
    setCopiedType(kind);
    setTimeout(() => setCopiedType(null), 1800);
  };

  const handleDownloadBundle = () => {
    const blob = new Blob([JSON.stringify(exportBundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nimbus_iq_ai_studio_bundle.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-[#0B0F18] border border-cyan-500/35 w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-[#0C1829] via-[#0B0F18] to-[#171208]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-300">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-white">
                  {draft.brandName} Studio &amp; Portal Data
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300">
                  {draft.iamAccount}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Customize metadata, curate TruthLayer &amp; Sovereign Earth data, and export JSON or HTML bundles
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/50">
          <div className="flex items-center gap-2">
            {[
              { id: 'profile' as const, label: 'Brand & Copy', icon: <Globe className="w-3.5 h-3.5" /> },
              {
                id: 'data' as const,
                label: `TruthLayer & Campaigns (${draft.publishedTruthLayerIds.length})`,
                icon: <Layers className="w-3.5 h-3.5" />,
              },
              { id: 'export' as const, label: 'JSON & HTML Bundle', icon: <Code2 className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 px-3 text-xs font-bold flex items-center gap-1.5 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-cyan-400 text-cyan-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button
              onClick={handleResetFromData}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sync from Studio Data</span>
            </button>
            <button
              onClick={handleSaveAndSync}
              className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save &amp; Sync MCP</span>
            </button>
          </div>
        </div>

        {/* Status Banner */}
        {(statusMsg || aiError) && (
          <div
            className={`mx-6 mt-4 p-3 rounded-xl border text-xs flex items-center gap-2 ${
              aiError
                ? 'bg-rose-950/30 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {aiError ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{aiError || statusMsg}</span>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Gemini 4 AI Editorial Co-Author */}
              <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-indigo-300 font-semibold">
                    <Sparkles className="w-4 h-4" />
                    <span>Gemini 4 Content Synthesizer (Grounded in Selected TruthLayer Data)</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {draft.publishedTruthLayerIds.length} records active
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={focusGoal}
                    onChange={(e) => setFocusGoal(e.target.value)}
                    placeholder="Editorial goal for NIMBUS iQ AI..."
                    className="flex-1 px-3 py-2 rounded-lg bg-[#080B12] border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-indigo-400"
                  />
                  <button
                    onClick={handleGeminiDraft}
                    disabled={aiLoading}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{aiLoading ? 'Synthesizing...' : 'Draft Copy with Gemini 4'}</span>
                  </button>
                </div>
                {aiFeaturedNote && (
                  <div className="text-xs text-indigo-200 bg-indigo-950/40 border border-indigo-500/25 rounded-lg p-2.5">
                    <strong className="text-indigo-300">Editorial Note: </strong>
                    {aiFeaturedNote}
                  </div>
                )}
              </div>

              {/* Editable Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-xs">
                  <span className="font-mono text-slate-400">Portal Domain</span>
                  <input
                    type="text"
                    value={draft.domain}
                    onChange={(e) => setDraft({ ...draft, domain: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono text-slate-400">IAM Ledger Endpoint</span>
                  <input
                    type="text"
                    value={draft.iamAccount}
                    onChange={(e) => setDraft({ ...draft, iamAccount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono text-slate-400">Brand Name</span>
                  <input
                    type="text"
                    value={draft.brandName}
                    onChange={(e) => setDraft({ ...draft, brandName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono text-slate-400">Hero Headline</span>
                  <input
                    type="text"
                    value={draft.heroHeadline}
                    onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono text-slate-400">Tagline</span>
                  <input
                    type="text"
                    value={draft.tagline}
                    onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-mono text-slate-400">Governing Quote</span>
                  <input
                    type="text"
                    value={draft.quote}
                    onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-xs">
                <span className="font-mono text-slate-400">Portal Mission Summary</span>
                <textarea
                  rows={3}
                  value={draft.missionSummary}
                  onChange={(e) => setDraft({ ...draft, missionSummary: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>

              <label className="block space-y-1.5 text-xs">
                <span className="font-mono text-slate-400">SEO Meta Description</span>
                <input
                  type="text"
                  value={draft.seoDescription}
                  onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-6">
              {/* Corridors & Sovereign Scenarios */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="text-xs font-mono text-amber-300 font-semibold">
                    Published Campaign Corridors ({draft.activeCorridors.length}/6)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ALL_CORRIDORS.map((c) => {
                      const active = draft.activeCorridors.includes(c);
                      return (
                        <button
                          key={c}
                          onClick={() => toggleItem('activeCorridors', c)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}
                        >
                          {c}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="text-xs font-mono text-cyan-300 font-semibold">
                    Published Sovereign Earth Scenarios ({draft.publishedScenarioIds.length}/3)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(CAMPAIGN_SCENARIOS).map((sc) => {
                      const active = draft.publishedScenarioIds.includes(sc.id);
                      return (
                        <button
                          key={sc.id}
                          onClick={() => toggleItem('publishedScenarioIds', sc.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* TruthLayer Records Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-300 font-semibold">
                    TruthLayer Primary Records Included in {draft.brandName} Bundle
                  </span>
                  <span className="text-slate-400 font-mono">
                    {draft.publishedTruthLayerIds.length}/{TRUTHLAYER_RECORDS.length} selected
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {TRUTHLAYER_RECORDS.map((rec) => {
                    const selected = draft.publishedTruthLayerIds.includes(rec.id);
                    const hash = integrityMap[rec.id]?.sha256;
                    return (
                      <button
                        key={rec.id}
                        onClick={() => toggleItem('publishedTruthLayerIds', rec.id)}
                        className={`p-3 rounded-xl border text-left transition-colors space-y-1 ${
                          selected
                            ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-100'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                          <span className="text-amber-300">{rec.category}</span>
                          <span
                            className={`uppercase px-1.5 py-0.5 rounded border ${
                              rec.provenance === 'verified'
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : rec.provenance === 'contested'
                                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                                : 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                            }`}
                          >
                            {rec.provenance}
                          </span>
                        </div>
                        <div className="text-xs font-bold leading-snug">{rec.title}</div>
                        <div className="text-[10px] font-mono text-slate-500 truncate">
                          {hash ? `SHA-256: ${hash.slice(0, 24)}...` : rec.archiveReference}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* JSON Bundle */}
              <div className="space-y-2.5 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-300 font-semibold">
                    {draft.brandName} Portal JSON Bundle
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopy('json')}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1"
                    >
                      {copiedType === 'json' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedType === 'json' ? 'Copied' : 'Copy JSON'}</span>
                    </button>
                    <button
                      onClick={handleDownloadBundle}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .json</span>
                    </button>
                  </div>
                </div>
                <pre className="p-3.5 rounded-xl bg-black/80 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-auto max-h-80">
                  {JSON.stringify(exportBundle, null, 2)}
                </pre>
              </div>

              {/* HTML Embed */}
              <div className="space-y-2.5 flex flex-col">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-amber-300 font-semibold">
                    HTML Section Embed
                  </span>
                  <button
                    onClick={() => handleCopy('html')}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1"
                  >
                    {copiedType === 'html' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedType === 'html' ? 'Copied' : 'Copy HTML'}</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-black/80 border border-slate-800 text-[11px] font-mono text-amber-200 overflow-auto max-h-80">
                  {htmlEmbedSnippet}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
