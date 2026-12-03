import React, { useEffect, useState } from 'react';
import {
  Eye,
  Map,
  Search,
  Terminal,
  Layers,
  BookOpen,
  Scale,
  Compass,
  Library,
  FileWarning,
  ArrowLeftRight,
  RotateCcw,
} from 'lucide-react';
import { WorldMapTab } from './WorldMapTab';
import { ArtifactExaminerTab } from './ArtifactExaminerTab';
import { VaticanTerminal } from './VaticanTerminal';
import { HypothesisBoard } from './HypothesisBoard';
import { CommandParserHUD } from './CommandParserHUD';
import { VerdictBoardTab } from './VerdictBoardTab';
import { InteractiveCodexTab } from './InteractiveCodexTab';
import { SmallpoxCaseTab } from './SmallpoxCaseTab';
import { ArchivesBrowserTab } from './ArchivesBrowserTab';
import { TrustLayerBridgePanel } from '../truthLayer/TrustLayerBridgePanel';
import { HypothesisNode } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';
import { NimbusSiteProfile } from '../../types/game';

export type EvidenceSubView =
  | 'overview'
  | 'command_hud'
  | 'world_map'
  | 'artifact'
  | 'smallpox'
  | 'archives'
  | 'vatican'
  | 'hypothesis'
  | 'codex'
  | 'verdict'
  | 'trust_bridge';

interface IlluminatiEvidenceGameProps {
  initialSubView?: EvidenceSubView;
  initialArchiveRecordId?: string;
  appliedTruthLayerIds?: string[];
  onDeployToSovereignEarth?: (recordId: string) => void;
  onOpenNimbusEditor?: () => void;
}

const CAMPAIGN_CORRIDORS: Array<{
  title: string;
  subtitle: string;
  detail: string;
  target: EvidenceSubView;
}> = [
  {
    title: 'Before 1492',
    subtitle: 'Ancient Americas',
    detail: 'Poverty Point, Cahokia, Chaco Canyon (~850–1250 CE), Maya.',
    target: 'command_hud',
  },
  {
    title: 'Atlantic Files',
    subtitle: 'Smallpox & Empires',
    detail: 'Mesoamerica ~1520 demographic dossier, Moorish science, trade.',
    target: 'smallpox',
  },
  {
    title: 'Orders & Empires',
    subtitle: 'The Archives',
    detail: 'Searchable primary sources, Vatican 1537 & Bavarian 1776 records.',
    target: 'archives',
  },
  {
    title: 'Architecture Files',
    subtitle: "World's Fairs & Masonry",
    detail: "1893 Columbian Exposition blueprints, Tesla AC & staff plaster.",
    target: 'artifact',
  },
  {
    title: 'Modern Shadows',
    subtitle: 'Codex & Verdict',
    detail: 'Lore of Giants, Newton Opticks, and 4-pillar verdict synthesis.',
    target: 'verdict',
  },
];

export const IlluminatiEvidenceGame: React.FC<IlluminatiEvidenceGameProps> = ({
  initialSubView,
  initialArchiveRecordId,
  appliedTruthLayerIds = [],
  onDeployToSovereignEarth,
  onOpenNimbusEditor,
}) => {
  const [subView, setSubView] = useState<EvidenceSubView>(initialSubView || 'overview');
  const [inspectArchiveId, setInspectArchiveId] = useState<string | undefined>(initialArchiveRecordId);
  const [activeCorridor, setActiveCorridor] = useState<string>('All Campaigns');
  const [visitedViews, setVisitedViews] = useState<EvidenceSubView[]>([initialSubView || 'overview']);
  const [nimbusProfile, setNimbusProfile] = useState<NimbusSiteProfile>(() =>
    mcpService.getNimbusProfile()
  );
  const [pinnedNodes, setPinnedNodes] = useState<HypothesisNode[]>([]);

  useEffect(() => {
    return mcpService.subscribeProfile(setNimbusProfile);
  }, []);
  const [fairObjectives, setFairObjectives] = useState({
    constructionRecords: true,
    architecturalPlans: true,
    compareTimelines: false,
    demolitionEvidence: false,
  });

  useEffect(() => {
    if (initialSubView) {
      setSubView(initialSubView);
      setVisitedViews((prev) => (prev.includes(initialSubView) ? prev : [...prev, initialSubView]));
    }
    if (initialArchiveRecordId) {
      setInspectArchiveId(initialArchiveRecordId);
    }
  }, [initialSubView, initialArchiveRecordId]);

  const navigateSubView = (nextView: EvidenceSubView, corridorTitle?: string) => {
    setSubView(nextView);
    setVisitedViews((prev) => (prev.includes(nextView) ? prev : [...prev, nextView]));
    if (corridorTitle) {
      setActiveCorridor(corridorTitle);
    }
  };

  const resetInvestigationSession = () => {
    setSubView('overview');
    setActiveCorridor('All Campaigns');
    setInspectArchiveId(undefined);
    setVisitedViews(['overview']);
    setPinnedNodes([]);
    setFairObjectives({
      constructionRecords: false,
      architecturalPlans: false,
      compareTimelines: false,
      demolitionEvidence: false,
    });
    soundFx.playPowerup();
  };

  const handlePinNode = (node: HypothesisNode) => {
    setPinnedNodes((prev) => [...prev, node]);
  };

  const toggleObjective = (key: keyof typeof fairObjectives) => {
    setFairObjectives((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      soundFx.playPowerup();
      mcpService.addPoints(10, `Investigation Objective Updated: ${String(key)}`);
      return next;
    });
  };

  const navItems: Array<{ id: EvidenceSubView; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Command Room', icon: <Eye className="w-3.5 h-3.5" /> },
    { id: 'command_hud', label: '8-Card Inventory', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'smallpox', label: 'Smallpox Dossier', icon: <FileWarning className="w-3.5 h-3.5" /> },
    { id: 'archives', label: 'The Archives', icon: <Library className="w-3.5 h-3.5" /> },
    { id: 'trust_bridge', label: 'Trust Layer Bridge', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
    { id: 'world_map', label: 'World Map', icon: <Map className="w-3.5 h-3.5" /> },
    { id: 'artifact', label: '1893 Artifact', icon: <Search className="w-3.5 h-3.5" /> },
    { id: 'vatican', label: 'Vatican Console', icon: <Terminal className="w-3.5 h-3.5" /> },
    { id: 'hypothesis', label: 'Hypothesis Map', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'codex', label: 'Giants & Opticks', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'verdict', label: 'Your Conclusion', icon: <Scale className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Dark Gold Command Room Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-amber-500/35 bg-[#0C0F17]">
        <img
          src="/assets/aistudio/Illuminati__The_Evidence_Game_2__1b4cc185.png"
          alt="Illuminati: The Evidence Game Command Room"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/80 to-[#090B10]/60 pointer-events-none" />

        <div className="relative z-10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-amber-300">
                <span>Explore</span>
                <span aria-hidden="true">·</span>
                <span>Investigate</span>
                <span aria-hidden="true">·</span>
                <span>Connect</span>
                <span aria-hidden="true">·</span>
                <span>Decide</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-wide text-amber-200">
                Illuminati: The Evidence Game
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Real history, deeper questions, bigger truth. Interrogate primary blueprints, examine the 1520 Mesoamerica dossier, browse SHA-256 verified archives, and separate documented facts from overreach.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start lg:self-end shrink-0">
              <button
                onClick={() => navigateSubView('trust_bridge')}
                className="px-4 py-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-semibold text-xs uppercase tracking-wider whitespace-nowrap transition-colors flex items-center gap-1.5"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Trust Layer Bridge ({appliedTruthLayerIds.length})</span>
              </button>
              <button
                onClick={() => navigateSubView('archives')}
                className="px-4 py-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-amber-500/35 text-amber-200 font-semibold text-xs uppercase tracking-wider whitespace-nowrap transition-colors"
              >
                Browse Archives
              </button>
              <button
                onClick={() => navigateSubView('command_hud')}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider whitespace-nowrap transition-colors"
              >
                Enter Chaco Parser
              </button>
            </div>
          </div>

          {/* Campaign Corridor Control & Investigation Progress Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-black/55 border border-amber-500/20 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-amber-300">
                Active Corridor: <strong className="text-white">{activeCorridor}</strong>
              </span>
              <span className="text-slate-600">|</span>
              <span className="font-mono text-slate-300">
                Modules Audited: <strong className="text-emerald-300">{visitedViews.length}/{navItems.length}</strong>
              </span>
              <span className="text-slate-600">|</span>
              <span className="font-mono text-slate-300">
                Board Pins: <strong className="text-amber-200">{pinnedNodes.length}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              {subView !== 'overview' && (
                <button
                  onClick={() => navigateSubView('overview', 'All Campaigns')}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold"
                >
                  Command Room
                </button>
              )}
              <button
                onClick={resetInvestigationSession}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Session</span>
              </button>
            </div>
          </div>

          {/* Single-Line Sub-Navigation Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-amber-500/20">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateSubView(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  subView === item.id
                    ? 'bg-amber-500 text-black font-bold'
                    : 'bg-black/50 text-slate-300 hover:text-white hover:bg-slate-800/80 border border-slate-800'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Dynamic Sub-Views */}
      {subView === 'command_hud' && (
        <CommandParserHUD
          appliedTruthLayerIds={appliedTruthLayerIds}
          onDeployToSovereignEarth={onDeployToSovereignEarth}
          onNavigateTab={(tab) => {
            if (tab === 'world_map') navigateSubView('world_map');
            else if (tab === 'verdict') navigateSubView('verdict');
            else navigateSubView('overview');
          }}
        />
      )}
      {subView === 'smallpox' && (
        <SmallpoxCaseTab
          onAddToEvidenceBoard={handlePinNode}
          appliedTruthLayerIds={appliedTruthLayerIds}
          onDeployToSovereignEarth={onDeployToSovereignEarth}
        />
      )}
      {subView === 'archives' && (
        <ArchivesBrowserTab
          initialRecordId={inspectArchiveId}
          appliedTruthLayerIds={appliedTruthLayerIds}
          onPinToBoard={handlePinNode}
          onDeployToSovereignEarth={onDeployToSovereignEarth}
        />
      )}
      {subView === 'trust_bridge' && (
        <TrustLayerBridgePanel
          appliedIds={appliedTruthLayerIds}
          campaignActive={Boolean(onDeployToSovereignEarth)}
          onApplyPrecedent={onDeployToSovereignEarth}
          onInspectInArchives={(id) => {
            setInspectArchiveId(id);
            navigateSubView('archives');
          }}
        />
      )}
      {subView === 'world_map' && <WorldMapTab />}
      {subView === 'artifact' && (
        <ArtifactExaminerTab
          appliedTruthLayerIds={appliedTruthLayerIds}
          onDeployToSovereignEarth={onDeployToSovereignEarth}
        />
      )}
      {subView === 'vatican' && <VaticanTerminal />}
      {subView === 'hypothesis' && <HypothesisBoard pinnedNodes={pinnedNodes} />}
      {subView === 'codex' && <InteractiveCodexTab onOpenWorldMap={() => navigateSubView('world_map')} />}
      {subView === 'verdict' && <VerdictBoardTab />}

      {/* Master Overview Hub */}
      {subView === 'overview' && (
        <div className="space-y-6">
          {/* 5 Campaign Corridors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {CAMPAIGN_CORRIDORS.map((corridor) => (
              <button
                key={corridor.title}
                onClick={() => navigateSubView(corridor.target, corridor.title)}
                className="p-4 rounded-2xl bg-[#11141D] hover:bg-[#161B26] border border-amber-500/25 hover:border-amber-400 text-left transition-colors flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="text-[11px] font-mono text-amber-400">{corridor.subtitle}</div>
                  <h3 className="font-display text-base font-bold text-amber-100 mt-1">
                    {corridor.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{corridor.detail}</p>
                </div>
                <span className="text-xs font-semibold text-amber-300">Open Archive →</span>
              </button>
            ))}
          </div>

          {/* 1893 Fair & Uploaded Platform Visual Showcase */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-[#11141D] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-amber-400">
                      Case 1893 · Chicago, USA
                    </div>
                    <h3 className="font-display text-2xl font-bold text-slate-100 mt-0.5">
                      1893 World's Columbian Exposition
                    </h3>
                  </div>
                  <button
                    onClick={() => setSubView('artifact')}
                    className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap"
                  >
                    Examine Blueprint
                  </button>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">
                  Over 200 monumental neoclassical structures rose across 686 acres in Jackson Park, powered by Nikola Tesla alternating current generators. Inspect the primary blueprints and demolition salvage ledgers.
                </p>

                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold text-slate-400">Investigation Objectives</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'constructionRecords' as const, label: 'Official construction timetables' },
                      { key: 'architecturalPlans' as const, label: 'Iron truss & staff elevations' },
                      { key: 'compareTimelines' as const, label: 'Compare labor & freight ledgers' },
                      { key: 'demolitionEvidence' as const, label: 'Salvage receipts & 1894 fire logs' },
                    ].map((obj) => (
                      <button
                        key={obj.key}
                        onClick={() => toggleObjective(obj.key)}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800 text-xs text-left transition-colors"
                      >
                        <span className="text-slate-200">{obj.label}</span>
                        <span
                          className={`font-mono font-semibold ml-2 ${
                            fairObjectives[obj.key] ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {fairObjectives[obj.key] ? 'Verified' : 'Pending'}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Visual Reference Panel using newly uploaded artwork */}
            <div className="lg:col-span-5 bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-mono text-amber-400">Evidence Platform Atlas</div>
                <h3 className="font-display text-lg font-bold text-amber-100">
                  Mesoamerica, Inventory &amp; Archives
                </h3>
              </div>

              <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                <img
                  src="/assets/aistudio/illuminati_TheEvidenceGame_f73008d9.png"
                  alt="Evidence Platform Atlas"
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-cover block"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSubView('smallpox')}
                  className="flex-1 py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 whitespace-nowrap"
                >
                  Open Smallpox Case
                </button>
                <button
                  onClick={() => setSubView('verdict')}
                  className="flex-1 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap"
                >
                  Open Your Conclusion
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live NIMBUS iQ AI Portal Attribution */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 rounded-xl bg-[#0D111A] border border-cyan-500/20 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-display font-bold text-cyan-300">{nimbusProfile.brandName}</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-300">{nimbusProfile.tagline}</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-[11px] text-amber-300">{nimbusProfile.domain}</span>
        </div>
        {onOpenNimbusEditor && (
          <button
            onClick={onOpenNimbusEditor}
            className="px-3 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 font-semibold text-xs whitespace-nowrap"
          >
            Edit {nimbusProfile.brandName}
          </button>
        )}
      </div>
    </div>
  );
};

