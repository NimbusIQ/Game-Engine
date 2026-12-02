import React, { useState } from 'react';
import { Scale, CheckCircle2, AlertTriangle, Sparkles, RotateCcw } from 'lucide-react';
import { VERDICT_CLAIMS } from './evidenceData';
import { VerdictCategory } from './types';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';
import { geminiGameService, EvidenceAiAnalysis } from '../../services/geminiService';

const VERDICT_CARDS: Array<{
  category: VerdictCategory;
  subtitle: string;
  accentClass: string;
}> = [
  {
    category: 'Established Facts',
    subtitle: 'Corroborated by primary records, dating, or engineering blueprints',
    accentClass: 'border-emerald-500/40 bg-emerald-950/15',
  },
  {
    category: 'Mixed Interpretation',
    subtitle: 'Real historical core overlaid with contested cultural or economic motives',
    accentClass: 'border-amber-500/40 bg-amber-950/15',
  },
  {
    category: 'Unresolved',
    subtitle: 'Plausible historical inquiry lacking decisive archival confirmation',
    accentClass: 'border-sky-500/40 bg-sky-950/15',
  },
  {
    category: 'Conspiracy Overreach',
    subtitle: 'Directly contradicted by physical evidence and primary documentation',
    accentClass: 'border-rose-500/40 bg-rose-950/15',
  },
];

export const VerdictBoardTab: React.FC = () => {
  const [assignments, setAssignments] = useState<Record<string, VerdictCategory>>({});
  const [selectedClaimId, setSelectedClaimId] = useState<string>(VERDICT_CLAIMS[0].id);
  const [evaluationResult, setEvaluationResult] = useState<{ correct: number; total: number } | null>(null);
  const [aiAudit, setAiAudit] = useState<EvidenceAiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const selectedClaim = VERDICT_CLAIMS.find((c) => c.id === selectedClaimId) || VERDICT_CLAIMS[0];

  const handleAssignCategory = (category: VerdictCategory) => {
    setAssignments((prev) => ({ ...prev, [selectedClaim.id]: category }));
    setEvaluationResult(null);
    soundFx.playLaser(580);
  };

  const handleVerifyVerdict = () => {
    let correct = 0;
    VERDICT_CLAIMS.forEach((claim) => {
      if (assignments[claim.id] === claim.expectedCategory) {
        correct++;
      }
    });
    setEvaluationResult({ correct, total: VERDICT_CLAIMS.length });
    soundFx.playPowerup();
    if (correct > 0) {
      mcpService.addPoints(correct * 10, `Verdict Synthesis Verified (${correct}/${VERDICT_CLAIMS.length})`);
    }
  };

  const handleReset = () => {
    setAssignments({});
    setEvaluationResult(null);
    setAiAudit(null);
    setAiError(null);
  };

  const handleRequestAiAudit = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const summaryLines = VERDICT_CLAIMS.map(
        (c) => `${c.statement} => User placed in: ${assignments[c.id] || 'Unassigned'}`
      );
      const res = await geminiGameService.analyzeEvidence({
        contextType: 'evidence_verdict',
        subject: 'Your Conclusion: 4-Pillar Evidence Verdict Evaluation',
        summary: 'Audit user classification across Established Facts, Mixed Interpretation, Unresolved, and Conspiracy Overreach.',
        items: summaryLines,
      });
      setAiAudit(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini 4 analyst route.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-amber-400">
            Final Synthesis · Evidence Classification Matrix
          </div>
          <h2 className="font-display text-2xl font-bold text-amber-100">
            Your Conclusion
          </h2>
          <p className="text-xs text-slate-400">
            Select an investigative claim below and assign it to one of the four evidentiary pillars.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleReset}
            className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            onClick={handleRequestAiAudit}
            disabled={aiLoading}
            className="px-4 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-semibold flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{aiLoading ? 'Auditing...' : 'Gemini 4 Hypothesis Audit'}</span>
          </button>
          <button
            onClick={handleVerifyVerdict}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center gap-1.5"
          >
            <Scale className="w-4 h-4" />
            <span>Verify Verdict</span>
          </button>
        </div>
      </div>

      {/* Claim Queue Selector */}
      <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-semibold text-slate-300">
          Investigative Claims ({Object.keys(assignments).length}/{VERDICT_CLAIMS.length} Classified)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {VERDICT_CLAIMS.map((claim) => {
            const assigned = assignments[claim.id];
            const isSelected = selectedClaimId === claim.id;
            const isVerifiedCorrect = evaluationResult && assigned === claim.expectedCategory;
            const isVerifiedWrong = evaluationResult && assigned && assigned !== claim.expectedCategory;

            return (
              <button
                key={claim.id}
                onClick={() => setSelectedClaimId(claim.id)}
                className={`p-3.5 rounded-xl border text-left transition-all space-y-1.5 ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400 truncate max-w-[160px]">{claim.source}</span>
                  <span
                    className={
                      isVerifiedCorrect
                        ? 'text-emerald-400 font-bold'
                        : isVerifiedWrong
                        ? 'text-rose-400 font-bold'
                        : assigned
                        ? 'text-amber-300'
                        : 'text-slate-500'
                    }
                  >
                    {assigned || 'Unassigned'}
                  </span>
                </div>
                <div className="text-xs text-slate-100 font-medium leading-snug">{claim.statement}</div>
                {evaluationResult && (
                  <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                    {claim.rationale}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Card Conclusion Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {VERDICT_CARDS.map((card) => {
          const placedClaims = VERDICT_CLAIMS.filter((c) => assignments[c.id] === card.category);
          const isCurrentTarget = assignments[selectedClaim.id] === card.category;

          return (
            <div
              key={card.category}
              className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 ${card.accentClass}`}
            >
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-slate-100">
                  {card.category}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">{card.subtitle}</p>
              </div>

              <div className="space-y-2 flex-1">
                {placedClaims.length === 0 ? (
                  <div className="text-xs text-slate-500 italic py-4">No claims assigned yet.</div>
                ) : (
                  placedClaims.map((pc) => (
                    <div
                      key={pc.id}
                      onClick={() => setSelectedClaimId(pc.id)}
                      className="p-2.5 rounded-lg bg-black/45 border border-slate-800 text-xs text-slate-200 cursor-pointer hover:border-amber-400/50"
                    >
                      {pc.statement}
                    </div>
                  ))
                )}
              </div>

              <button
                onClick={() => handleAssignCategory(card.category)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                  isCurrentTarget
                    ? 'bg-amber-500 text-black'
                    : 'bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200'
                }`}
              >
                {isCurrentTarget ? 'Assigned Here' : 'Assign Selected Claim'}
              </button>
            </div>
          );
        })}
      </div>

      {evaluationResult && (
        <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-xs text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Verdict Calibration Score: {evaluationResult.correct} of {evaluationResult.total} claims aligned with primary archival evidence.
          </span>
        </div>
      )}

      {aiError && (
        <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {aiAudit && (
        <div className="p-5 rounded-2xl bg-[#11141D] border border-amber-500/35 space-y-2 text-xs">
          <div className="font-mono text-amber-300 font-semibold">
            Gemini 4 Archival Audit · Confidence {aiAudit.confidenceScore}%
          </div>
          <p className="text-slate-200 leading-relaxed">{aiAudit.analysis}</p>
          <p className="text-slate-400 italic">Recommended Next Inquiry: {aiAudit.nextQuestion}</p>
        </div>
      )}
    </div>
  );
};
