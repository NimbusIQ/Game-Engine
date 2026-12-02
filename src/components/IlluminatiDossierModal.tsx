import React, { useState } from 'react';
import { Eye, Shield, Key, Sparkles, X, ChevronRight, Triangle, Award } from 'lucide-react';
import { soundFx } from '../services/audioSynth';

interface IlluminatiDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  isIlluminatiMode: boolean;
  onToggleIlluminatiMode: (enabled: boolean) => void;
}

const DOSSIERS = [
  {
    id: 'dossier_1',
    title: 'The Eye of Horus & The 60FPS Harmonic Loop',
    classification: 'TOP SECRET // DEGREE 33',
    date: 'Autumn Equinox 2026',
    excerpt:
      'Our Bavarian gaming cartographers discovered in 1776 that requestAnimationFrame frequency corresponds precisely to harmonic delta-time. By locking the tick loop to Golden Ratio interpolation, player reflexes bypass standard biological latency.',
    ruleBuff: 'Sacred Eye of Providence enemies spawn with rotating pyramids. Defeating them releases 432Hz golden relics worth 3.33x points.',
  },
  {
    id: 'dossier_2',
    title: 'The Manus.iam & Nimbus Atmospheric Treaty',
    classification: 'CORPORATE CONCLAVE // EYES ONLY',
    date: 'October 1, 2026',
    excerpt:
      'Under the cover of architectural weather resistance, the Nimbus Roofing IAM team at nimbusroofing.com engineered high-velocity deflection aerodynamics. Shingle geometry mirrors the stealth triangular facets of our Bavarian obelisks.',
    ruleBuff: 'MCP telemetry directly channels Nimbus Points from hailstone fragmentation into persistent cloud ledgers.',
  },
  {
    id: 'dossier_3',
    title: 'October 2026 Chronos Time Dilation Dynamic',
    classification: 'QUANTUM CHRONOMETRY',
    date: 'October 3, 2026',
    excerpt:
      'Gemini 4+ neural foresight allows the player core to decouple from standard temporal progression. Pressing [SHIFT] triggers Chronos Dilation, reducing enemy projectile velocity by 50% while weapon recharge speeds remain unhindered.',
    ruleBuff: 'Use Chronos to weave through impossible bullet clusters and reflect incoming beams back into the pyramid core.',
  },
];

export const IlluminatiDossierModal: React.FC<IlluminatiDossierModalProps> = ({
  isOpen,
  onClose,
  isIlluminatiMode,
  onToggleIlluminatiMode,
}) => {
  const [selectedDossier, setSelectedDossier] = useState(DOSSIERS[0]);

  if (!isOpen) return null;

  const handleToggle = () => {
    const next = !isIlluminatiMode;
    onToggleIlluminatiMode(next);
    soundFx.playIlluminatiRelic();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-[#0B0914] border border-amber-500/40 w-full max-w-4xl rounded-3xl shadow-[0_0_80px_rgba(245,158,11,0.2)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-amber-500/20 flex items-center justify-between bg-gradient-to-r from-amber-950/40 via-purple-950/20 to-black">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
              <Eye className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black uppercase tracking-tight text-amber-300">
                  Illuminati Gaming Conclave Dossiers
                </h2>
                <span className="text-[9px] bg-amber-500/20 text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded font-mono font-bold">
                  ARCHIVE LEVEL 33
                </span>
              </div>
              <p className="text-xs text-amber-500/70">
                Decrypted sacred video game dynamics, secret lore & the Eye of Providence
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left menu */}
          <div className="md:col-span-5 space-y-3">
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-500/80 mb-2">
              Classified Declassified Files
            </div>
            {DOSSIERS.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDossier(d)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                  selectedDossier.id === d.id
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                    : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                <div className="space-y-1 overflow-hidden">
                  <div className="text-[9px] font-mono text-amber-400/90 font-bold uppercase">
                    {d.classification}
                  </div>
                  <div className="text-xs font-bold truncate text-white">{d.title}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{d.date}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-400 shrink-0 mt-2" />
              </button>
            ))}

            {/* Secret Mode Toggle Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/20 via-purple-900/30 to-black border border-amber-500/30 space-y-3 mt-4">
              <div className="flex items-center gap-2 text-amber-400">
                <Triangle className="w-4 h-4 fill-amber-400/40" />
                <span className="text-xs font-black uppercase tracking-wider">Secret Illuminati Mode</span>
              </div>
              <p className="text-[11px] text-amber-200/80 leading-normal">
                Enables sacred golden geometric HUD, Eye of Providence seeker enemies, and 3.33x points.
              </p>
              <button
                onClick={handleToggle}
                className={`w-full py-2.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  isIlluminatiMode
                    ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/30 font-black'
                    : 'bg-white/10 text-amber-300 hover:bg-white/20 border border-amber-500/30'
                }`}
              >
                <Eye className="w-4 h-4" />
                {isIlluminatiMode ? 'Active: Degree 33 Protocol ON' : 'Engage Illuminati Mode'}
              </button>
            </div>
          </div>

          {/* Right file reader */}
          <div className="md:col-span-7 bg-black/60 border border-amber-500/20 rounded-2xl p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-amber-500/20 pb-3">
                <div className="text-[9px] font-mono text-amber-400 uppercase tracking-widest">
                  DECRYPTED ARCHIVE // {selectedDossier.classification}
                </div>
                <h3 className="text-lg font-black text-white mt-1">{selectedDossier.title}</h3>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                  Logged by: The Council of Thirteen • {selectedDossier.date}
                </div>
              </div>

              <div className="text-xs text-amber-100/90 leading-relaxed font-serif italic bg-amber-950/20 p-4 rounded-xl border border-amber-500/20">
                "{selectedDossier.excerpt}"
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase text-amber-400 font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Applied Game Engine Dynamics
                </div>
                <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-xs text-slate-200 leading-normal">
                  {selectedDossier.ruleBuff}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/5 flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Novus Ordo Ludorum Protocol</span>
              <span className="text-amber-400">Status: Declassified 2026</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
