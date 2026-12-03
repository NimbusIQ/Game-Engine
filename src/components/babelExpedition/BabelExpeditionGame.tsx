import React, { useState } from 'react';
import {
  Compass,
  Shield,
  Users,
  GitBranch,
  Languages,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MapPin,
} from 'lucide-react';
import {
  INITIAL_CREW,
  EXPEDITION_WAYPOINTS,
  AST_SCENARIOS,
  SEMITIC_SCENARIOS,
} from './babelData';
import { CrewMember, EncounterChoice, RigState } from './types';
import { AstPruningMinigame } from './AstPruningMinigame';
import { SemiticRootMatrix } from './SemiticRootMatrix';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';
import { geminiGameService, EvidenceAiAnalysis } from '../../services/geminiService';

export const BabelExpeditionGame: React.FC = () => {
  const [rig, setRig] = useState<RigState>({
    hull: 94,
    fuel: 82,
    cipherBandwidth: 100,
    stealth: 78,
    syndicateAlert: 22,
    dispersalTrust: 45,
    milesCovered: 0,
  });
  const [crew, setCrew] = useState<CrewMember[]>(INITIAL_CREW);
  const [waypointIndex, setWaypointIndex] = useState<number>(0);
  const [expeditionLog, setExpeditionLog] = useState<string[]>([
    'Mobile SIGINT Rig deployed along the Georgian Military Highway approaching The Darial Gorge Checkpoint.',
  ]);
  const [activeHack, setActiveHack] = useState<{
    type: 'ast' | 'semitic';
    choice: EncounterChoice;
  } | null>(null);
  const [sandboxMode, setSandboxMode] = useState<'encounter' | 'ast_lab' | 'semitic_lab'>('encounter');
  const [aiDispatch, setAiDispatch] = useState<EvidenceAiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const failureReason =
    rig.hull <= 0
      ? 'Rig Hull Integrity reached 0%: mobile SIGINT chassis immobilized.'
      : rig.fuel <= 0
      ? 'Auxiliary Fuel & Battery Cells depleted: unable to power transponder rig.'
      : rig.syndicateAlert >= 100
      ? 'Syntax Syndicate Alert hit 100%: border checkpoints locked down across sector.'
      : null;
  const isFailed = Boolean(failureReason);
  const isCompleted = !isFailed && waypointIndex >= EXPEDITION_WAYPOINTS.length;
  const currentWaypoint = !isCompleted && !isFailed ? EXPEDITION_WAYPOINTS[waypointIndex] : null;

  const applyChoiceEffects = (choice: EncounterChoice) => {
    setRig((prev) => ({
      hull: Math.max(0, Math.min(100, prev.hull + choice.effects.hullDelta)),
      fuel: Math.max(0, Math.min(100, prev.fuel + choice.effects.fuelDelta)),
      cipherBandwidth: prev.cipherBandwidth,
      stealth: Math.max(0, Math.min(100, prev.stealth + choice.effects.stealthDelta)),
      syndicateAlert: Math.max(0, Math.min(100, prev.syndicateAlert + choice.effects.syndicateDelta)),
      dispersalTrust: Math.max(0, Math.min(100, prev.dispersalTrust + choice.effects.dispersalDelta)),
      milesCovered: prev.milesCovered + choice.effects.milesDelta,
    }));

    // Update crew stamina slightly on rugged routes
    setCrew((prev) =>
      prev.map((member) => {
        const drain = choice.effects.hullDelta < 0 ? 10 : 4;
        const nextStamina = Math.max(20, member.stamina - drain);
        return {
          ...member,
          stamina: nextStamina,
          status: nextStamina < 45 ? 'Fatigued' : 'Active',
        };
      })
    );

    setExpeditionLog((prev) => [choice.outcomeText, ...prev]);
    setWaypointIndex((i) => i + 1);
    setActiveHack(null);
    setAiDispatch(null);
    setAiError(null);
    soundFx.playNimbusPointDing();
    mcpService.addPoints(30, `Babel Expedition Milestone: ${choice.label}`);
  };

  const handleSelectChoice = (choice: EncounterChoice) => {
    if (choice.requiresHack) {
      setActiveHack({ type: choice.requiresHack, choice });
      return;
    }
    applyChoiceEffects(choice);
  };

  const handleResetExpedition = () => {
    setRig({
      hull: 94,
      fuel: 82,
      cipherBandwidth: 100,
      stealth: 78,
      syndicateAlert: 22,
      dispersalTrust: 45,
      milesCovered: 0,
    });
    setCrew(INITIAL_CREW);
    setWaypointIndex(0);
    setActiveHack(null);
    setAiDispatch(null);
    setAiError(null);
    setExpeditionLog([
      'Mobile SIGINT Rig re-initialized at the Caucasus frontier. Ready for Darial Gorge infiltration.',
    ]);
  };

  const handleRequestDispatchBrief = async () => {
    if (!currentWaypoint) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await geminiGameService.analyzeEvidence({
        contextType: 'babel_dispatch',
        subject: currentWaypoint.name,
        summary: currentWaypoint.summary,
        items: crew.map((c) => `${c.role}: ${c.specialty}`),
      });
      setAiDispatch(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach Gemini 4 analyst route.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="bg-[#11141D] border border-amber-500/25 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
            <span>The Babel Conspiracy</span>
            <span aria-hidden="true">·</span>
            <span>Miles: {rig.milesCovered}</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">Dispersal Trust: {rig.dispersalTrust}%</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-400">Syndicate Alert: {rig.syndicateAlert}%</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-amber-100">
            Babel Expedition & Cryptographic Rig
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setSandboxMode('encounter')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              sandboxMode === 'encounter' ? 'bg-amber-500 text-black font-bold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Expedition Route</span>
          </button>
          <button
            onClick={() => setSandboxMode('ast_lab')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              sandboxMode === 'ast_lab' ? 'bg-amber-500 text-black font-bold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>AST Pruning Lab</span>
          </button>
          <button
            onClick={() => setSandboxMode('semitic_lab')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              sandboxMode === 'semitic_lab' ? 'bg-amber-500 text-black font-bold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>Semitic Root Matrix</span>
          </button>
        </div>
      </div>

      {/* Standalone Minigame Labs */}
      {sandboxMode === 'ast_lab' && (
        <AstPruningMinigame
          scenario={AST_SCENARIOS[0]}
          onSuccess={() => mcpService.addPoints(20, 'AST Tree-LSTM Lab Practice Solved')}
        />
      )}

      {sandboxMode === 'semitic_lab' && (
        <div className="space-y-4">
          {SEMITIC_SCENARIOS.map((sc) => (
            <SemiticRootMatrix
              key={sc.id}
              scenario={sc}
              onSuccess={() => mcpService.addPoints(20, `Semitic Cipher Decoded: ${sc.title}`)}
            />
          ))}
        </div>
      )}

      {/* Main Oregon-Trail Espionage Workspace */}
      {sandboxMode === 'encounter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: Waypoint Progress + Active Encounter / Hack */}
          <div className="lg:col-span-8 space-y-6">
            {/* Waypoint Route Strip */}
            <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {EXPEDITION_WAYPOINTS.map((wp, idx) => {
                  const isDone = idx < waypointIndex;
                  const isCurrent = idx === waypointIndex;
                  return (
                    <div
                      key={wp.id}
                      className={`p-3 rounded-xl border text-xs transition-colors ${
                        isCurrent
                          ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                          : isDone
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                          : 'bg-slate-950/60 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] mb-1">
                        <span>Stop 0{idx + 1}</span>
                        {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                        {isCurrent && <MapPin className="w-3.5 h-3.5 text-amber-400" />}
                      </div>
                      <div className="font-semibold truncate">{wp.name}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Hacking Modal Override inside Stage */}
            {activeHack && !isFailed ? (
              activeHack.type === 'ast' ? (
                <AstPruningMinigame
                  key={AST_SCENARIOS[0].id}
                  scenario={AST_SCENARIOS[0]}
                  onSuccess={() => applyChoiceEffects(activeHack.choice)}
                  onCancel={() => setActiveHack(null)}
                />
              ) : (
                <SemiticRootMatrix
                  key={SEMITIC_SCENARIOS[waypointIndex % SEMITIC_SCENARIOS.length].id}
                  scenario={SEMITIC_SCENARIOS[waypointIndex % SEMITIC_SCENARIOS.length]}
                  onSuccess={() => applyChoiceEffects(activeHack.choice)}
                  onCancel={() => setActiveHack(null)}
                />
              )
            ) : isFailed ? (
              <div className="bg-[#11141D] border border-rose-500/45 rounded-2xl p-8 text-center space-y-4">
                <AlertTriangle className="w-10 h-10 text-rose-400 mx-auto" />
                <h3 className="font-display text-2xl font-bold text-rose-100">
                  Expedition Compromised
                </h3>
                <p className="text-sm text-rose-200/90 max-w-lg mx-auto">
                  {failureReason} Re-initialize your Mobile SIGINT Rig to reattempt the Caucasus corridor.
                </p>
                <button
                  onClick={handleResetExpedition}
                  className="px-5 py-2.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-black font-bold text-xs inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Rig &amp; Retry Route</span>
                </button>
              </div>
            ) : currentWaypoint ? (
              <div className="bg-[#11141D] border border-amber-500/30 rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-mono text-xs text-amber-400">{currentWaypoint.region}</div>
                    <h3 className="font-display text-2xl font-bold text-slate-100">
                      {currentWaypoint.name}
                    </h3>
                  </div>

                  <button
                    onClick={handleRequestDispatchBrief}
                    disabled={aiLoading}
                    className="px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiLoading ? 'Analyzing Route...' : 'Request Gemini 4 Recon'}</span>
                  </button>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">{currentWaypoint.summary}</p>

                {aiError && (
                  <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{aiError}</span>
                  </div>
                )}

                {aiDispatch && (
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-1.5 text-xs">
                    <div className="font-mono text-amber-300 font-semibold">
                      Gemini 4 Recon Assessment · Confidence {aiDispatch.confidenceScore}%
                    </div>
                    <p className="text-slate-200 leading-relaxed">{aiDispatch.analysis}</p>
                    <p className="text-slate-400 italic">Next Inquiry: {aiDispatch.nextQuestion}</p>
                  </div>
                )}

                <div className="space-y-3 pt-2">
                  <div className="text-xs font-semibold text-slate-400">Select Tactical Action</div>
                  {currentWaypoint.choices.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => handleSelectChoice(ch)}
                      className="w-full p-4 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-left transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-amber-100">{ch.label}</div>
                        <div className="text-xs text-slate-400">{ch.detail}</div>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono text-xs font-semibold whitespace-nowrap self-start sm:self-center">
                        {ch.requiresHack === 'ast'
                          ? 'Launch AST Hack'
                          : ch.requiresHack === 'semitic'
                          ? 'Launch Cipher Matrix'
                          : 'Execute Route'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#11141D] border border-emerald-500/40 rounded-2xl p-8 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h3 className="font-display text-2xl font-bold text-slate-100">
                  Expedition Uplink Complete
                </h3>
                <p className="text-sm text-slate-300 max-w-lg mx-auto">
                  Your SIGINT Rig cleared all four Babel Conspiracy checkpoints across {rig.milesCovered} miles with {rig.dispersalTrust}% Dispersal Alliance trust.
                </p>
                <button
                  onClick={handleResetExpedition}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Start New Expedition</span>
                </button>
              </div>
            )}

            {/* Expedition Dispatch Log */}
            <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-200">Expedition Field Log</h3>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {expeditionLog.map((entry, i) => (
                  <div key={i} className="text-xs text-slate-300 py-1.5 border-b border-slate-800/60 last:border-0">
                    {entry}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Mobile SIGINT Rig & 4-Person Crew Roster */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                <Shield className="w-4 h-4 text-amber-400" />
                <span>Mobile SIGINT Rig Telemetry</span>
              </div>

              <div className="space-y-3 text-xs font-mono">
                {[
                  { label: 'Rig Hull Integrity', val: rig.hull, color: 'bg-emerald-500' },
                  { label: 'Auxiliary Fuel / Cell', val: rig.fuel, color: 'bg-amber-500' },
                  { label: 'Thermal Stealth', val: rig.stealth, color: 'bg-sky-500' },
                  { label: 'Syndicate Alert', val: rig.syndicateAlert, color: 'bg-rose-500' },
                ].map((m) => (
                  <div key={m.label} className="space-y-1">
                    <div className="flex justify-between text-slate-300">
                      <span>{m.label}</span>
                      <span>{m.val}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div className={`h-full ${m.color}`} style={{ width: `${m.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#11141D] border border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Specialist Crew (4)</span>
              </div>
              <div className="space-y-2.5">
                {crew.map((member) => (
                  <div key={member.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-100">{member.name}</span>
                      <span className="font-mono text-amber-400">{member.stamina}%</span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {member.role} · {member.status}
                    </div>
                    <div className="text-[11px] text-slate-500">{member.specialty}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
