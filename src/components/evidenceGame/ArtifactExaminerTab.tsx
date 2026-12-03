import React, { useState } from 'react';
import { 
  ZoomIn, ZoomOut, CheckCircle2, FileText, Building2, Wrench, Newspaper,
  Camera, Users, Eye, Sparkles, ArrowLeftRight
} from 'lucide-react';
import { PRIMARY_ARTIFACT } from './evidenceData';
import { EvidenceClassification } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';
import confetti from 'canvas-confetti';

interface ArtifactExaminerTabProps {
  appliedTruthLayerIds?: string[];
  onDeployToSovereignEarth?: (recordId: string) => void;
}

export const ArtifactExaminerTab: React.FC<ArtifactExaminerTabProps> = ({
  appliedTruthLayerIds = [],
  onDeployToSovereignEarth,
}) => {
  const isBridged = appliedTruthLayerIds.includes('tl_chicago_1893_fair');
  const [artifact] = useState(PRIMARY_ARTIFACT);
  const [classification, setClassification] = useState<EvidenceClassification | null>('DOCUMENTED');
  const [activeCategory, setActiveCategory] = useState<string>('Architecture');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleClassify = (type: EvidenceClassification) => {
    setClassification(type);
    soundFx.playPowerup();
    mcpService.addPoints(15, `Artifact Classified as [${type}] in Investigation Ledger`);
    
    if (type === 'DOCUMENTED') {
      setFeedback('Classification Validated: The Administration Building construction drawings are officially cataloged in the Library of Congress and corroborated by Westinghouse electrical contracts.');
    } else if (type === 'DISPUTED') {
      setFeedback('Noted Disputed Inquiry: You have flagged the 20-month construction window and subsequent rapid destruction by fire for deeper timeline interrogation.');
    } else if (type === 'SYMBOLIC') {
      setFeedback('Symbolic Interpretation: Highlights the Roman triumphal arch and gilded dome as emblems of imperial industrial triumph over agrarian tradition.');
    } else {
      setFeedback('Unsupported Flag: Marked as lacking verified empirical corroboration in primary deed registries.');
    }

    confetti({
      particleCount: 25,
      spread: 50,
      origin: { y: 0.7 },
      colors: ['#38BDF8', '#FACC15', '#10B981'],
    });
  };

  const categories = [
    { name: 'Architecture', icon: <Building2 className="w-4 h-4" /> },
    { name: 'Engineering', icon: <Wrench className="w-4 h-4" /> },
    { name: 'Newspapers', icon: <Newspaper className="w-4 h-4" /> },
    { name: 'City Records', icon: <FileText className="w-4 h-4" /> },
    { name: 'Photographs', icon: <Camera className="w-4 h-4" /> },
    { name: 'Eyewitness Accounts', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 border border-amber-500/30 p-5 rounded-3xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded font-bold">
              INVESTIGATION WORKBENCH
            </span>
            <span className="text-xs text-slate-400 font-mono">ID: {artifact.id}</span>
          </div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight mt-1">
            Examine: Artifact
          </h2>
          <p className="text-xs text-slate-300">
            Classify the evidence. <span className="text-amber-400 font-bold">What does it really show?</span>
          </p>
        </div>

        {/* Classification Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => handleClassify('DOCUMENTED')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all ${
              classification === 'DOCUMENTED'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400 shadow-lg shadow-emerald-500/20'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            Documented
          </button>

          <button
            onClick={() => handleClassify('DISPUTED')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all ${
              classification === 'DISPUTED'
                ? 'bg-amber-500/20 text-amber-300 border-amber-400 shadow-lg shadow-amber-500/20'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            Disputed
          </button>

          <button
            onClick={() => handleClassify('SYMBOLIC')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all ${
              classification === 'SYMBOLIC'
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-lg shadow-cyan-500/20'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            Symbolic
          </button>

          <button
            onClick={() => handleClassify('UNSUPPORTED')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all ${
              classification === 'UNSUPPORTED'
                ? 'bg-rose-500/20 text-rose-300 border-rose-400 shadow-lg shadow-rose-500/20'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
            Unsupported
          </button>

          {onDeployToSovereignEarth && (
            <button
              onClick={() => onDeployToSovereignEarth('tl_chicago_1893_fair')}
              disabled={isBridged}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
                isBridged
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-black'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{isBridged ? 'Bridged in Nexus' : 'Bridge to Nexus'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Examination Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Visual Blueprint Document Viewer (8 cols) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative bg-[#0A0D14] border border-amber-500/30 rounded-3xl overflow-hidden p-6 shadow-2xl min-h-[460px] flex flex-col justify-between group">
            {/* Blueprint Header */}
            <div className="flex justify-between items-start border-b border-amber-500/20 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase text-amber-400 tracking-wider">
                  PRIMARY HISTORICAL BLUEPRINT // LOC NO. 1893-COL-044
                </span>
                <h3 className="text-xl font-black text-amber-200 uppercase tracking-tight">
                  Administration Building • World's Columbian Exposition (1893)
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Jackson Park, Chicago, Illinois • Richard Morris Hunt, FAIA
                </p>
              </div>

              <div className="flex items-center gap-2 bg-black/60 p-1.5 rounded-xl border border-white/10">
                <button
                  onClick={() => setZoomLevel(Math.max(0.8, zoomLevel - 0.2))}
                  className="p-1.5 text-slate-400 hover:text-white"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-mono text-cyan-400 px-1 font-bold">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel(Math.min(1.8, zoomLevel + 0.2))}
                  className="p-1.5 text-slate-400 hover:text-white"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Stylized Architectural Canvas Vector Rendering */}
            <div className="py-8 flex items-center justify-center overflow-hidden relative">
              <div
                className="transition-transform duration-300 transform-gpu relative p-6 border border-amber-500/20 rounded-2xl bg-[#080B12]/80 max-w-xl w-full"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                {/* SVG Blueprint Representation of the Administration Building */}
                <svg viewBox="0 0 500 280" className="w-full h-auto text-amber-400 stroke-current fill-none">
                  {/* Grid Lines */}
                  <defs>
                    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(245, 158, 11, 0.08)" strokeWidth="0.5"/>
                    </pattern>
                  </defs>
                  <rect width="500" height="280" fill="url(#grid)" />

                  {/* Ground Line */}
                  <line x1="20" y1="250" x2="480" y2="250" strokeWidth="2" stroke="rgba(245, 158, 11, 0.6)" />

                  {/* Grand Colonnade Base */}
                  <rect x="70" y="160" width="360" height="90" strokeWidth="1.5" stroke="rgba(245, 158, 11, 0.5)" />
                  {/* Columns */}
                  {[90, 120, 150, 180, 210, 240, 270, 300, 330, 360, 390].map((cx) => (
                    <line key={cx} x1={cx} y1="160" x2={cx} y2="250" strokeWidth="1" stroke="rgba(245, 158, 11, 0.35)" />
                  ))}

                  {/* Second Tier Octagonal Base */}
                  <polygon points="130,160 170,110 330,110 370,160" strokeWidth="1.5" stroke="rgba(245, 158, 11, 0.6)" />

                  {/* Monumental Dome */}
                  <path d="M 180 110 Q 250 20 320 110" strokeWidth="2" stroke="#FACC15" />
                  {/* Cupola & Lantern */}
                  <rect x="238" y="24" width="24" height="25" strokeWidth="1" stroke="#FACC15" />
                  <line x1="250" y1="24" x2="250" y2="6" strokeWidth="1.5" stroke="#FACC15" />
                  <circle cx="250" cy="5" r="3" fill="#FACC15" />

                  {/* Dimension Annotations */}
                  <line x1="60" y1="250" x2="60" y2="24" stroke="rgba(56, 189, 248, 0.5)" strokeDasharray="3 3" />
                  <text x="35" y="140" fill="#38BDF8" fontSize="9" fontFamily="monospace">277 FT</text>
                  <line x1="70" y1="262" x2="430" y2="262" stroke="rgba(56, 189, 248, 0.5)" strokeDasharray="3 3" />
                  <text x="220" y="272" fill="#38BDF8" fontSize="9" fontFamily="monospace">260 FT WIDTH</text>
                </svg>

                {/* Stamp & Seal */}
                <div className="absolute bottom-3 right-3 text-right">
                  <div className="border border-amber-500/40 p-1.5 rounded bg-black/60 inline-block font-mono text-[8px] text-amber-300">
                    <div>BURNHAM & ROOT • ARCHITECTS</div>
                    <div>APPROVED: OCT 1891</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Mystery Prompt Box */}
            <div className="bg-amber-950/30 border border-amber-500/30 p-4 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold font-mono uppercase">
                <Sparkles className="w-4 h-4" /> Critical Analysis Prompt
              </div>
              <p className="text-xs text-amber-100 leading-relaxed font-serif italic">
                "{artifact.mysteryPrompt}"
              </p>
            </div>
          </div>

          {/* Feedback & NIMBUS iQ AI Box */}
          {feedback && (
            <div className="p-4 bg-slate-900 border border-cyan-500/30 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-cyan-400 text-xs font-bold uppercase tracking-wider font-mono">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-4 h-4" /> NIMBUS iQ AI Dossier Analysis
                </span>
                <span className="text-[10px] text-emerald-400">Classified: {classification}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {feedback}
              </p>
              <div className="text-[10px] text-slate-500 font-mono pt-1 border-t border-white/5">
                {artifact.aiAnalysis}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Categories & Source Details (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Categories Selector */}
          <div className="p-5 bg-slate-900/90 border border-white/10 rounded-3xl space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 font-bold block">
              Evidence Categories
            </span>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setActiveCategory(c.name)}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all ${
                    activeCategory === c.name
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className="text-amber-400">{c.icon}</span>
                  <span className="truncate">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Source Details Card */}
          <div className="p-5 bg-slate-900/90 border border-amber-500/30 rounded-3xl space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold block">
              Source Details
            </span>
            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex justify-between border-b border-white/5 pb-1">
                <span className="text-slate-500">Architect:</span>
                <span className="text-white font-bold">{artifact.architectOrSource}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-1">
                <span className="text-slate-500">Date:</span>
                <span className="text-white">{artifact.era}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-1">
                <span className="text-slate-500">Type:</span>
                <span className="text-cyan-400">{artifact.type} Drawing</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-1">
                <span className="text-slate-500">Archive:</span>
                <span className="text-slate-300 truncate max-w-[150px]">{artifact.archiveSource}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Verified Primary
                </span>
              </div>
            </div>

            {/* Verified Details Checklist */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                Empirical Checkpoints
              </span>
              <ul className="space-y-1.5 text-[11px] text-slate-300">
                {artifact.verifiedDetails.map((v, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">✓</span>
                    <span>{v}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Quote Footer */}
            <div className="p-3 bg-black/40 border border-white/5 rounded-2xl text-[11px] text-slate-400 font-serif italic text-center">
              "Context matters. So does what's missing."
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
