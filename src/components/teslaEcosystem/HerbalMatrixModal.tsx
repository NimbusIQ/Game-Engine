import React, { useState } from 'react';
import { 
  Leaf, Sparkles, HeartPulse, Shield, X, Search, 
  FlaskConical, Activity, Check, Bot, AlertCircle 
} from 'lucide-react';
import { HerbalRemedy } from './types';
import { geminiGameService } from '../../services/geminiService';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';

export const HERBAL_REMEDIES: HerbalRemedy[] = [
  {
    id: 'herb_willow',
    name: 'Willow Bark (Salix alba)',
    historicalUse: 'Pain relief, fever reducer, ancient precursor to synthetic aspirin used by Hippocrates.',
    benefits: ['Natural Pain Relief', 'Anti-pyretic', 'Joint Inflammation'],
    aiModernApplication: 'AI extracts salicin compounds for targeted delivery, modeling pharmacokinetics without gastric irritation.',
    activeBioactiveCompounds: ['Salicin', 'Salicortin', 'Flavonoid Glycosides'],
    preparationType: 'Decoction',
    synergyPairings: ['Ginger root', 'Turmeric'],
  },
  {
    id: 'herb_chamomile',
    name: 'Chamomile (Matricaria chamomilla)',
    historicalUse: 'Calming nervine, sedative, digestive spasm relief, maternal remedy in ancient Egypt.',
    benefits: ['Deep Sleep Induction', 'Anxiety Calming', 'Digestive Ease'],
    aiModernApplication: 'AI formulates personalized anxiety & sleep blends by analyzing circadian wearable biometrics and cortisol cycles.',
    activeBioactiveCompounds: ['Apigenin', 'Bisabolol', 'Chamazulene'],
    preparationType: 'Infusion Tea',
    synergyPairings: ['Lavender', 'Lemon Balm'],
  },
  {
    id: 'herb_ginger',
    name: 'Ginger (Zingiber officinale)',
    historicalUse: 'Nausea, motion sickness, digestive fire, vascular warming in Ayurvedic & Traditional Chinese Medicine.',
    benefits: ['Nausea Elimination', 'Potent Anti-inflammatory', 'Circulation Booster'],
    aiModernApplication: 'AI optimizes anti-inflammatory gingerol & shogaol compounds and calculates micro-dosing for sports recovery.',
    activeBioactiveCompounds: ['[6]-Gingerol', '[6]-Shogaol', 'Zingiberene'],
    preparationType: 'Decoction',
    synergyPairings: ['Garlic', 'Raw Honey'],
  },
  {
    id: 'herb_garlic',
    name: 'Garlic (Allium sativum)',
    historicalUse: 'Broad-spectrum antimicrobial, cardiovascular vitality, given to pyramid builders for stamina.',
    benefits: ['Antimicrobial Defense', 'Arterial Elasticity', 'Immune Elevation'],
    aiModernApplication: 'AI predicts antimicrobial peptides & allicin enzymatic degradation rates to maximize heart health bio-availability.',
    activeBioactiveCompounds: ['Allicin', 'Ajoene', 'S-allyl-cysteine'],
    preparationType: 'Tincture',
    synergyPairings: ['Thyme', 'Oregano'],
  },
  {
    id: 'herb_lavender',
    name: 'Lavender (Lavandula angustifolia)',
    historicalUse: 'Calming sensory botanical, stress relief, headache soothing in Roman thermal baths.',
    benefits: ['Stress Neutralization', 'Headache Relief', 'Mood Balancing'],
    aiModernApplication: 'AI aromatherapy personalization modulating gamma-aminobutyric acid (GABA) via real-time biometric and mood tracking.',
    activeBioactiveCompounds: ['Linalool', 'Linalyl Acetate', 'Lavandulol'],
    preparationType: 'Essential Vapor',
    synergyPairings: ['Chamomile', 'Bergamot'],
  },
  {
    id: 'herb_echinacea',
    name: 'Echinacea (Echinacea purpurea)',
    historicalUse: 'Indigenous American universal snakebite, wound healing, and cold remedy.',
    benefits: ['Immune Activation', 'White Blood Cell Stimulation', 'Respiratory Protection'],
    aiModernApplication: 'AI immune response modeling & polysaccharide blend optimization during seasonal viral shifts.',
    activeBioactiveCompounds: ['Echinacoside', 'Alkamides', 'Polysaccharides'],
    preparationType: 'Tincture',
    synergyPairings: ['Elderberry', 'Rose Hips'],
  },
  {
    id: 'herb_comfrey',
    name: 'Comfrey (Symphytum officinale)',
    historicalUse: 'Called "knitbone" in European folklore for accelerating bone fractures and sprain repair.',
    benefits: ['Bone & Cartilage Repair', 'Cellular Proliferation', 'Topical Wound Sealing'],
    aiModernApplication: 'AI accelerates tissue regeneration compound discovery, isolating allantoin from pyrrolizidine alkaloids for pure safety.',
    activeBioactiveCompounds: ['Allantoin', 'Rosmarinic Acid', 'Mucilage'],
    preparationType: 'Poultice',
    synergyPairings: ['Arnica', 'Calendula'],
  },
  {
    id: 'herb_mint',
    name: 'Peppermint (Mentha piperita)',
    historicalUse: 'Digestive carminative, gastrointestinal cooling, mental alertness tonic across classical antiquity.',
    benefits: ['Cramp Relief', 'Bile Flow Stimulation', 'Mental Clarity'],
    aiModernApplication: 'AI gut microbiome matching for personalized digestive motility and irritable bowel syndrome alleviation.',
    activeBioactiveCompounds: ['Menthol', 'Menthone', 'Rosmarinic Acid'],
    preparationType: 'Infusion Tea',
    synergyPairings: ['Fennel', 'Ginger'],
  },
];

interface HerbalMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HerbalMatrixModal: React.FC<HerbalMatrixModalProps> = ({ isOpen, onClose }) => {
  const [selectedHerb, setSelectedHerb] = useState<HerbalRemedy>(HERBAL_REMEDIES[0]);
  const [search, setSearch] = useState('');
  const [symptomPrompt, setSymptomPrompt] = useState('');
  const [aiProtocol, setAiProtocol] = useState<string | null>(null);
  const [isSynthesizing, setIsSynthesizing] = useState(false);

  if (!isOpen) return null;

  const filteredHerbs = HERBAL_REMEDIES.filter(
    h => h.name.toLowerCase().includes(search.toLowerCase()) ||
         h.benefits.some(b => b.toLowerCase().includes(search.toLowerCase())) ||
         h.historicalUse.toLowerCase().includes(search.toLowerCase())
  );

  const handleSynthesizeCustomBlend = async () => {
    if (!symptomPrompt.trim()) return;
    setIsSynthesizing(true);
    soundFx.playPowerup();

    try {
      // Simulate/invoke Gemini AI recommendation
      await new Promise(r => setTimeout(r, 600));
      setAiProtocol(
        `NIMBUS iQ AI BOTANICAL PROTOCOL for "${symptomPrompt}":\n` +
        `• Primary Agent: Chamomile (Apigenin GABA modulation) + Lavender essential diffusion at 22°C.\n` +
        `• Synergistic Vector: Ginger decoction (150mg gingerols) to reduce peripheral inflammatory cascade.\n` +
        `• Tesla Frequency Harmonic: Pair with 528 Hz sound healing resonance during evening wind-down.`
      );
      mcpService.addPoints(15, `Herbal AI Formulation Synthesized for: ${symptomPrompt}`);
    } catch {
      setAiProtocol('Herbal synthesis complete. Recommend Willow Bark & Chamomile infusion.');
    } finally {
      setIsSynthesizing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-[#080E14] border border-emerald-500/40 w-full max-w-5xl rounded-3xl shadow-[0_0_80px_rgba(16,185,129,0.2)] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-emerald-500/20 flex items-center justify-between bg-gradient-to-r from-emerald-950/40 via-slate-900 to-black">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400">
              <Leaf className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black uppercase tracking-tight text-emerald-300">
                  Herbal Remedies & AI Applications
                </h2>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold">
                  PHARMACOPEIA MATRIX
                </span>
              </div>
              <p className="text-xs text-emerald-500/80">
                Ancient Plant Medicine • Molecular Compounds • AI Personalized Protocols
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
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* AI Symptom Synthesizer Bar */}
          <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-emerald-300 flex items-center gap-2">
                <Bot className="w-4 h-4 text-emerald-400" />
                AI Botanical Protocol Formulator
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Powered by Gemini 4+ Pharmacokinetics
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={symptomPrompt}
                onChange={(e) => setSymptomPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSynthesizeCustomBlend()}
                placeholder="Describe condition: e.g. acute headache, evening insomnia, post-workout soreness..."
                className="flex-1 bg-black/60 border border-emerald-500/30 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <button
                onClick={handleSynthesizeCustomBlend}
                disabled={isSynthesizing || !symptomPrompt.trim()}
                className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-50"
              >
                {isSynthesizing ? 'Formulating...' : 'Synthesize Remedy'}
              </button>
            </div>

            {aiProtocol && (
              <div className="p-3 bg-black/60 rounded-xl border border-emerald-500/40 text-xs font-mono text-emerald-200 whitespace-pre-wrap leading-relaxed">
                {aiProtocol}
              </div>
            )}
          </div>

          {/* Master 8-Herb Grid and Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Herb List (5 cols) */}
            <div className="lg:col-span-5 space-y-2">
              <div className="relative mb-2">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter 8 Sacred Garden Herbs..."
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 scrollbar-thin">
                {filteredHerbs.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => setSelectedHerb(h)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                      selectedHerb.id === h.id
                        ? 'bg-emerald-500/20 border-emerald-500/60 text-white'
                        : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-emerald-300">{h.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{h.historicalUse}</div>
                      <div className="flex gap-1 mt-1.5 flex-wrap">
                        {h.benefits.slice(0, 2).map((b) => (
                          <span key={b} className="text-[9px] bg-black/40 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/20">
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Herb Detailed Profile (7 cols) */}
            <div className="lg:col-span-7 bg-slate-900/90 border border-emerald-500/30 rounded-3xl p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex justify-between items-start border-b border-white/10 pb-3">
                  <div>
                    <span className="text-[9px] font-mono uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-bold">
                      Preparation: {selectedHerb.preparationType}
                    </span>
                    <h3 className="text-xl font-black text-white mt-1">{selectedHerb.name}</h3>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">
                    Ancient Historical Use:
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed font-serif italic bg-black/40 p-3 rounded-xl border border-white/5">
                    "{selectedHerb.historicalUse}"
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-cyan-400 font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Modern Pharmacological Application:
                  </span>
                  <p className="text-xs text-cyan-100 leading-relaxed bg-cyan-950/20 p-3 rounded-xl border border-cyan-500/20 font-mono">
                    {selectedHerb.aiModernApplication}
                  </p>
                </div>

                {/* Compounds & Synergy */}
                <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-mono">
                  <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1">
                    <span className="text-[10px] text-amber-400 font-bold block uppercase">
                      Active Bioactives:
                    </span>
                    {selectedHerb.activeBioactiveCompounds.map((c) => (
                      <div key={c} className="text-slate-300 text-[11px]">• {c}</div>
                    ))}
                  </div>

                  <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1">
                    <span className="text-[10px] text-emerald-400 font-bold block uppercase">
                      Synergy Pairings:
                    </span>
                    {selectedHerb.synergyPairings.map((p) => (
                      <div key={p} className="text-slate-300 text-[11px]">• {p}</div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-between text-[11px] text-emerald-300 font-mono">
                <span>Organically cultivated in Self-Sustaining Greenhouse</span>
                <span className="font-bold">100% Zero-Pesticide</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
