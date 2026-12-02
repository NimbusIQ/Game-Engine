import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Sparkles, Network, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  GIANTS_LORE_ENTRIES,
  MATERIAL_SHADER_SPECS,
  OPTICKS_EXCERPTS,
} from './evidenceData';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';

type CodexSection = 'giants' | 'opticks' | 'mindmaps';

interface InteractiveCodexTabProps {
  onOpenWorldMap?: () => void;
}

export const InteractiveCodexTab: React.FC<InteractiveCodexTabProps> = ({ onOpenWorldMap }) => {
  const [section, setSection] = useState<CodexSection>('giants');
  const [selectedGiantId, setSelectedGiantId] = useState<string>(GIANTS_LORE_ENTRIES[0].id);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [incidenceAngle, setIncidenceAngle] = useState<number>(42);
  const [dispersionPower, setDispersionPower] = useState<number>(1.52);

  const prismCanvasRef = useRef<HTMLCanvasElement>(null);
  const activeGiant = GIANTS_LORE_ENTRIES.find((g) => g.id === selectedGiantId) || GIANTS_LORE_ENTRIES[0];

  // Draw Newton's Opticks chromatic refraction & prism dispersion simulation
  useEffect(() => {
    if (section !== 'opticks') return;
    const canvas = prismCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 680;
    const H = 300;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, W, H);

    // Subtle measurement grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Equilateral glass prism center
    const pTop = { x: 310, y: 65 };
    const pLeft = { x: 225, y: 230 };
    const pRight = { x: 395, y: 230 };

    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pLeft.x, pLeft.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#94A3B8';
    ctx.stroke();

    // Incident white beam
    const rad = ((incidenceAngle - 35) * Math.PI) / 180;
    const entryX = 264;
    const entryY = 154;
    const srcX = 20;
    const srcY = entryY - Math.tan(rad) * (entryX - srcX);

    ctx.beginPath();
    ctx.moveTo(srcX, srcY);
    ctx.lineTo(entryX, entryY);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Dispersed 7-band Newtonian spectrum inside & exiting the prism
    const bands = [
      { label: 'Red', color: '#EF4444', offset: -0.14 },
      { label: 'Orange', color: '#F97316', offset: -0.08 },
      { label: 'Yellow', color: '#EAB308', offset: -0.02 },
      { label: 'Green', color: '#22C55E', offset: 0.04 },
      { label: 'Blue', color: '#3B82F6', offset: 0.1 },
      { label: 'Indigo', color: '#6366F1', offset: 0.16 },
      { label: 'Violet', color: '#A855F7', offset: 0.22 },
    ];

    const spreadFactor = (dispersionPower - 1.3) * 180;
    bands.forEach((b, idx) => {
      const exitX = 352;
      const exitY = 148 + idx * 4.5;
      const outAngle = rad * 0.4 + 0.22 + b.offset * (spreadFactor / 30);
      const endX = 650;
      const endY = exitY + Math.sin(outAngle) * 260;

      // Internal ray
      ctx.beginPath();
      ctx.moveTo(entryX, entryY);
      ctx.lineTo(exitX, exitY);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Emergent spectrum ray
      ctx.beginPath();
      ctx.moveTo(exitX, exitY);
      ctx.lineTo(endX, endY);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillText(`Incidence: ${incidenceAngle}° · Crown Index n=${dispersionPower.toFixed(2)}`, 18, 24);
  }, [section, incidenceAngle, dispersionPower]);

  const handleAnswerQuiz = (entryId: string, optionIdx: number, correctIdx: number) => {
    setQuizAnswers((prev) => ({ ...prev, [entryId]: optionIdx }));
    if (optionIdx === correctIdx) {
      soundFx.playPowerup();
      mcpService.addPoints(15, `Codex Verification Passed: ${entryId}`);
    } else {
      soundFx.playExplosion(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Codex Sub-Tabs */}
      <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-amber-400">
            Empirical Study Dossiers & Primary Archives
          </div>
          <h2 className="font-display text-2xl font-bold text-amber-100">
            Interactive Research Codex
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setSection('giants')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              section === 'giants' ? 'bg-amber-500 text-black font-bold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Lore of Giants</span>
          </button>
          <button
            onClick={() => setSection('opticks')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              section === 'opticks' ? 'bg-amber-500 text-black font-bold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Opticks & Material Shaders</span>
          </button>
          <button
            onClick={() => setSection('mindmaps')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              section === 'mindmaps' ? 'bg-amber-500 text-black font-bold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>NotebookLM Mind Maps</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: Lore of Giants */}
      {section === 'giants' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-2.5">
            {GIANTS_LORE_ENTRIES.map((entry) => (
              <button
                key={entry.id}
                onClick={() => setSelectedGiantId(entry.id)}
                className={`w-full p-4 rounded-xl border text-left transition-colors ${
                  selectedGiantId === entry.id
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                    : 'bg-[#11141D] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-[11px] font-mono text-amber-400">{entry.tradition}</div>
                <div className="font-display text-base font-bold mt-0.5">{entry.title}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 bg-[#11141D] border border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <div className="text-xs font-mono text-amber-400">{activeGiant.tradition}</div>
              <h3 className="font-display text-2xl font-bold text-slate-100 mt-1">
                {activeGiant.title}
              </h3>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">{activeGiant.summary}</p>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-200">Core Study Points</div>
              <ul className="space-y-2 text-xs text-slate-300">
                {activeGiant.keyPoints.map((pt, idx) => (
                  <li key={idx} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
                    {pt}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/30 text-xs text-amber-100">
              <span className="font-semibold text-amber-300">Empirical Consensus: </span>
              {activeGiant.empiricalStatus}
            </div>

            {/* Interactive Codex Check */}
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="text-xs font-semibold text-slate-200">
                Study Check: {activeGiant.quizQuestion.prompt}
              </div>
              <div className="space-y-2">
                {activeGiant.quizQuestion.options.map((opt, idx) => {
                  const picked = quizAnswers[activeGiant.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === activeGiant.quizQuestion.correctIndex;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleAnswerQuiz(activeGiant.id, idx, activeGiant.quizQuestion.correctIndex)}
                      className={`w-full p-2.5 rounded-lg border text-xs text-left transition-colors ${
                        isPicked
                          ? isCorrect
                            ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200'
                            : 'border-rose-500 bg-rose-950/40 text-rose-200'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizAnswers[activeGiant.id] !== undefined && (
                <div className="text-xs text-slate-300 flex items-start gap-2 pt-1">
                  {quizAnswers[activeGiant.id] === activeGiant.quizQuestion.correctIndex ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <span>{activeGiant.quizQuestion.explanation}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Newton's Opticks & Material Shader Properties */}
      {section === 'opticks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <div className="text-xs font-mono text-amber-400">
                Sir Isaac Newton · Opticks (1730 Fourth Edition)
              </div>
              <h3 className="font-display text-xl font-bold text-slate-100 mt-0.5">
                Interactive Chromatic Dispersion Simulator
              </h3>
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800">
              <canvas
                ref={prismCanvasRef}
                width={680}
                height={300}
                className="w-full h-auto block"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5 block">
                <div className="flex justify-between font-mono text-slate-300">
                  <span>Beam Incidence Angle</span>
                  <span>{incidenceAngle}°</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={65}
                  value={incidenceAngle}
                  onChange={(e) => setIncidenceAngle(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>

              <label className="space-y-1.5 block">
                <div className="flex justify-between font-mono text-slate-300">
                  <span>Refractive Index (n)</span>
                  <span>{dispersionPower.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={1.33}
                  max={1.75}
                  step={0.01}
                  value={dispersionPower}
                  onChange={(e) => setDispersionPower(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </label>
            </div>

            <div className="space-y-3 pt-2">
              {OPTICKS_EXCERPTS.map((ex) => (
                <div key={ex.title} className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="text-xs font-semibold text-amber-300">{ex.title}</div>
                  <p className="text-xs text-slate-300 italic leading-relaxed">"{ex.quote}"</p>
                  <div className="text-[11px] font-mono text-slate-500">{ex.note}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <div className="text-xs font-mono text-amber-400">
                Surface Rendering & Artifact PBR Specs
              </div>
              <h3 className="font-display text-lg font-bold text-slate-100 mt-0.5">
                MDLMaterial & SCNShadable Reference
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Physical shading semantics used to model historical stonework, gilded domes, and optical flint glass.
              </p>
            </div>

            <div className="space-y-2.5">
              {MATERIAL_SHADER_SPECS.map((spec) => (
                <div key={spec.semantic} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-amber-300 font-semibold truncate">{spec.semantic}</span>
                    <span className="text-slate-500 shrink-0">{spec.framework}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{spec.summary}</p>
                  <div className="text-[11px] font-mono text-slate-500">Range: {spec.defaultRange}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: NotebookLM Mind Maps Explorer */}
      {section === 'mindmaps' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-amber-400">Synthesis Map 01</div>
                <h3 className="font-display text-lg font-bold text-slate-100">
                  Hidden Histories & Ancient Discoveries
                </h3>
              </div>
              {onOpenWorldMap && (
                <button
                  onClick={onOpenWorldMap}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap"
                >
                  Open World Map
                </button>
              )}
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <img
                src="/assets/aistudio/NotebookLM_Mind_Map__4__d222d03b.png"
                alt="Hidden Histories and Ancient Discoveries Mind Map"
                referrerPolicy="no-referrer"
                className="w-full h-auto block"
              />
            </div>
          </div>

          <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-amber-400">Synthesis Map 02</div>
                <h3 className="font-display text-lg font-bold text-slate-100">
                  American Indian Religious Traditions
                </h3>
              </div>
              {onOpenWorldMap && (
                <button
                  onClick={onOpenWorldMap}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold whitespace-nowrap"
                >
                  Inspect Cahokia & Chaco
                </button>
              )}
            </div>
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
              <img
                src="/assets/aistudio/NotebookLM_Mind_Map__5__6d8355f0.png"
                alt="American Indian Religious Traditions Mind Map"
                referrerPolicy="no-referrer"
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
