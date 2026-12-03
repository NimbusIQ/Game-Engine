import React, { useEffect, useState } from 'react';
import { Languages, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { SemiticPuzzleScenario } from './types';
import { SEMITIC_SCENARIOS } from './babelData';
import { soundFx } from '../../services/audioSynth';

interface SemiticRootMatrixProps {
  scenario?: SemiticPuzzleScenario;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const BINYANIM_OPTIONS: Array<SemiticPuzzleScenario['targetBinyan']> = [
  'Paal (Simple Active)',
  'Piel (Intensive)',
  'Hiphil (Causative)',
];

export const SemiticRootMatrix: React.FC<SemiticRootMatrixProps> = ({
  scenario = SEMITIC_SCENARIOS[0],
  onSuccess,
  onCancel,
}) => {
  const [slots, setSlots] = useState<[string, string, string]>(['', '', '']);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [selectedBinyan, setSelectedBinyan] = useState<SemiticPuzzleScenario['targetBinyan']>('Paal (Simple Active)');
  const [selectedOrder, setSelectedOrder] = useState<'VSO' | 'SVO'>('VSO');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSolved, setIsSolved] = useState(false);

  useEffect(() => {
    setSlots(['', '', '']);
    setActiveSlot(0);
    setSelectedBinyan('Paal (Simple Active)');
    setSelectedOrder('VSO');
    setFeedback(null);
    setIsSolved(false);
  }, [scenario.id]);

  const handleAssignConsonant = (letter: string) => {
    if (isSolved) return;
    const next: [string, string, string] = [...slots] as [string, string, string];
    next[activeSlot] = letter;
    setSlots(next);
    setActiveSlot((prev) => (prev + 1) % 3);
    setFeedback(null);
    soundFx.playLaser(520);
  };

  const handleVerifyCipher = () => {
    const rootMatches =
      slots[0] === scenario.targetRoot[0] &&
      slots[1] === scenario.targetRoot[1] &&
      slots[2] === scenario.targetRoot[2];

    if (!rootMatches) {
      setFeedback('Triliteral shoresh root mismatch. Re-examine the intercepted root consonants.');
      soundFx.playExplosion(false);
      return;
    }

    if (selectedBinyan !== scenario.targetBinyan) {
      setFeedback('Binyan verbal stem mismatch. Adjust the morphological template.');
      soundFx.playExplosion(false);
      return;
    }

    if (selectedOrder !== scenario.targetOrder) {
      setFeedback(`Word order mismatch: switch syntactic register between VSO and SVO.`);
      soundFx.playExplosion(false);
      return;
    }

    setIsSolved(true);
    setFeedback(`Cipher Decoded: ${scenario.decodedTranslation}`);
    soundFx.playIlluminatiRelic();
    onSuccess?.();
  };

  const handleReset = () => {
    setSlots(['', '', '']);
    setActiveSlot(0);
    setSelectedBinyan('Paal (Simple Active)');
    setSelectedOrder('VSO');
    setFeedback(null);
    setIsSolved(false);
  };

  return (
    <div className="bg-[#0D111A] border border-amber-500/30 rounded-2xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
            <Languages className="w-4 h-4" />
            <span>Semitic Root Matrix · Shoresh & Binyanim</span>
          </div>
          <h3 className="font-display text-lg font-bold text-slate-100 mt-0.5">
            {scenario.title}
          </h3>
        </div>
        <div className="font-mono text-xs text-slate-400">
          Intercept: <span className="text-amber-300">{scenario.interceptCode}</span>
        </div>
      </div>

      <p className="text-xs text-slate-300">{scenario.clue}</p>

      {/* Triliteral Root Slots */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-300">
          1. Construct Triliteral Root (C1 · C2 · C3)
        </div>
        <div className="flex items-center gap-3">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlot(idx)}
              className={`w-16 h-14 rounded-xl border font-mono text-xl font-bold flex flex-col items-center justify-center transition-colors ${
                activeSlot === idx
                  ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-100'
              }`}
            >
              <span>{slots[idx] || '_'}</span>
              <span className="text-[9px] text-slate-400 font-normal">R{idx + 1}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {scenario.availableConsonants.map((letter) => (
            <button
              key={letter}
              onClick={() => handleAssignConsonant(letter)}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 font-mono text-sm font-semibold text-slate-100 transition-colors"
            >
              {letter}
            </button>
          ))}
        </div>
      </div>

      {/* Binyan & Word Order Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300">2. Binyan Verbal Pattern</div>
          <div className="flex flex-col gap-1.5">
            {BINYANIM_OPTIONS.map((b) => (
              <button
                key={b}
                onClick={() => setSelectedBinyan(b)}
                className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                  selectedBinyan === b
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300">3. Syntactic Word Order</div>
          <div className="grid grid-cols-2 gap-2">
            {(['VSO', 'SVO'] as const).map((ord) => (
              <button
                key={ord}
                onClick={() => setSelectedOrder(ord)}
                className={`py-3 px-3 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                  selectedOrder === ord
                    ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {ord === 'VSO' ? 'VSO (Verb-Subj-Obj)' : 'SVO (Subj-Verb-Obj)'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            isSolved
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-amber-950/30 border-amber-500/40 text-amber-200'
          }`}
        >
          {isSolved ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>{feedback}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={handleReset}
          className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Matrix</span>
        </button>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              onClick={onCancel}
              className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Close
            </button>
          )}
          <button
            onClick={handleVerifyCipher}
            disabled={isSolved}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black text-xs font-bold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSolved ? 'Transmission Decoded' : 'Decrypt Transmission'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
