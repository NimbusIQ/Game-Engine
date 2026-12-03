import React, { useState } from 'react';
import { 
  Bot, Sparkles, Cpu, Wand2, RefreshCw, MessageSquare, 
  Target, AlertTriangle, CheckCircle, ShieldAlert 
} from 'lucide-react';
import { geminiGameService } from '../services/geminiService';
import { GameModConfig } from '../types/game';
import confetti from 'canvas-confetti';

interface AiDirectorPanelProps {
  onLoadGameConfig: (config: GameModConfig) => void;
  activeDirective?: { title: string; directive: string; color: string };
  lastRunStats?: {
    score: number;
    difficulty: string;
    bossesDefeated: number;
    accuracy: number;
    nimbusPoints: number;
  } | null;
}

export const AiDirectorPanel: React.FC<AiDirectorPanelProps> = ({
  onLoadGameConfig,
  activeDirective,
  lastRunStats,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<{
    grade: string;
    combatSummary: string;
    tacticalAdvice: string;
    illuminatiRank: string;
  } | null>(null);
  const [isDebriefing, setIsDebriefing] = useState(false);

  const handleSynthesizeMod = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setApiError(null);
    try {
      const mod = await geminiGameService.generateGameMod(prompt);
      onLoadGameConfig(mod);
      confetti({
        particleCount: 50,
        spread: 70,
        origin: { y: 0.7 },
        colors: ['#00E5FF', '#A855F7', '#FACC15'],
      });
      setPrompt('');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to synthesize mode.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRunDebrief = async () => {
    if (!lastRunStats) return;
    setIsDebriefing(true);
    setApiError(null);
    try {
      const result = await geminiGameService.getTacticalDebrief(lastRunStats);
      setDebrief(result);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to generate tactical debrief.');
    } finally {
      setIsDebriefing(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-purple-500/30 rounded-2xl p-5 shadow-2xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-white">Gemini 4+ Game Director</h3>
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 font-mono font-bold">
                October 2026 Engine
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Procedural combat balancing & neural game synthesizer
            </p>
          </div>
        </div>
      </div>

      {/* Active Live Combat Directive */}
      {activeDirective && (
        <div 
          className="p-3 rounded-xl border space-y-1 transition-all"
          style={{ 
            backgroundColor: `${activeDirective.color}15`, 
            borderColor: `${activeDirective.color}40` 
          }}
        >
          <div className="flex items-center justify-between">
            <span 
              className="text-[9px] font-mono font-black uppercase tracking-wider"
              style={{ color: activeDirective.color }}
            >
              ⚡ {activeDirective.title}
            </span>
            <span className="text-[8px] uppercase tracking-widest text-slate-400 font-mono">Live Telemetry</span>
          </div>
          <p className="text-[11px] text-slate-200 leading-snug font-medium">
            {activeDirective.directive}
          </p>
        </div>
      )}

      {/* Active Error Banner */}
      {apiError && (
        <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-950/30 text-xs text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{apiError}</span>
        </div>
      )}

      {/* AI Game Synthesizer Input */}
      <div className="space-y-2">
        <label className="text-[10px] uppercase font-black text-slate-400 tracking-wider flex items-center gap-1.5">
          <Wand2 className="w-3.5 h-3.5 text-purple-400" />
          Synthesize Game Mode with Gemini 4+
        </label>
        <div className="relative">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSynthesizeMod()}
            placeholder="e.g. Supercell Hailstorm with 33rd Degree Bosses..."
            className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors pr-24"
          />
          <button
            onClick={handleSynthesizeMod}
            disabled={isGenerating || !prompt.trim()}
            className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all flex items-center gap-1 disabled:opacity-40"
          >
            {isGenerating ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3" />
            )}
            {isGenerating ? 'Building' : 'Generate'}
          </button>
        </div>
        <div className="flex gap-1.5 flex-wrap pt-1">
          {['Nimbus Storm Interceptor', 'Sacred Pyramid Siege', 'Hypersonic Chronos'].map((preset) => (
            <button
              key={preset}
              onClick={() => setPrompt(preset)}
              className="text-[9px] bg-white/5 hover:bg-white/10 border border-white/5 rounded-md px-2 py-1 text-slate-400 hover:text-slate-200 font-mono transition-all"
            >
              + {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Tactical AI Debriefing Section */}
      {lastRunStats && (
        <div className="p-3.5 bg-black/40 border border-white/10 rounded-xl space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
              <Target className="w-3 h-3 text-cyan-400" /> Run Debrief Available
            </span>
            <button
              onClick={handleRunDebrief}
              disabled={isDebriefing}
              className="text-[10px] text-purple-400 hover:underline flex items-center gap-1 font-mono font-bold"
            >
              {isDebriefing ? 'Analyzing...' : 'Request AI Evaluation'}
            </button>
          </div>

          {debrief && (
            <div className="space-y-2 pt-2 border-t border-white/5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-[10px]">Evaluation Grade:</span>
                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono font-black text-sm border border-purple-500/30">
                  {debrief.grade}
                </span>
              </div>
              <p className="text-slate-200 text-[11px] leading-relaxed">
                {debrief.combatSummary}
              </p>
              <div className="p-2 rounded bg-purple-950/30 border border-purple-500/20 text-[10px] text-purple-200 font-mono">
                💡 <span className="font-bold">Tactical Advice:</span> {debrief.tacticalAdvice}
              </div>
              <div className="text-[9px] text-amber-400 font-mono flex items-center gap-1">
                <span>Conclave Rank:</span>
                <span className="font-bold underline">{debrief.illuminatiRank}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
