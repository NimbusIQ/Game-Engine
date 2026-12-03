import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  FileSearch,
  FlaskConical,
  History,
  Scale,
  ShieldOff,
} from 'lucide-react';
import { INHERITANCE_ENDINGS } from '../../game/lastHuman/content';
import {
  EpistemicCategory,
  GameCommand,
  GameMode,
  InheritanceEndingId,
  LastHumanState,
} from '../../game/lastHuman/types';

interface CommandLabViewProps {
  mode: Extract<GameMode, 'command' | 'lab'>;
  state: LastHumanState;
  onDispatch: (cmd: GameCommand) => void;
}

const EPISTEMIC_LABEL: Record<EpistemicCategory, { text: string; color: string }> = {
  verified_record: { text: 'Verified Record', color: 'text-[#54B7A4]' },
  inference: { text: 'Inference', color: 'text-[#E8B65B]' },
  forecast: { text: 'Forecast', color: 'text-[#9CB2C9]' },
  unknown: { text: 'Unknown', color: 'text-[#D96B5F]' },
};

export const CommandLabView: React.FC<CommandLabViewProps> = ({
  mode,
  state,
  onDispatch,
}) => {
  const [commandTab, setCommandTab] = useState<'events' | 'policies' | 'chronicle'>('events');
  const [amendDayMap, setAmendDayMap] = useState<Record<string, number>>({});

  if (mode === 'lab') {
    const canChooseEnding =
      state.stage >= 5 ||
      state.buildings.some((b) => b.blueprintId === 'genesis_core') ||
      state.day >= 12;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Research Portfolio */}
          <div className="lg:col-span-7 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#263545] pb-2">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#54B7A4]" />
                <h2 className="font-display text-base font-bold text-[#EEE8D8]">
                  Basin Research Portfolio
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#C7D1D8]">
                Knowledge Available: {state.resources.knowledge}
              </span>
            </div>

            <div className="space-y-2.5">
              {state.research.map((proj) => {
                const isActive = state.activeResearchId === proj.id;
                return (
                  <div
                    key={proj.id}
                    className="p-3 rounded-lg bg-[#0D141D] border border-[#263545] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#EEE8D8]">
                          {proj.name}
                        </span>
                        <span className="text-[10px] font-mono uppercase text-[#9CB2C9]">
                          {proj.track.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-[#C7D1D8]">{proj.summary}</p>
                      <div className="text-[11px] font-mono tabular-nums text-[#9CB2C9]">
                        Cost: {proj.knowledgeCost} Knowledge · Progress: {proj.daysCompleted}/
                        {proj.daysRequired} days
                      </div>
                    </div>

                    {proj.completed ? (
                      <span className="text-xs font-mono text-[#54B7A4] shrink-0 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </span>
                    ) : isActive ? (
                      <span className="text-xs font-mono text-[#E8B65B] shrink-0">
                        Active ({proj.daysCompleted}/{proj.daysRequired}d)
                      </span>
                    ) : (
                      <button
                        onClick={() => onDispatch({ type: 'start_research', projectId: proj.id })}
                        disabled={state.resources.knowledge < proj.knowledgeCost}
                        className="px-3 py-2 rounded-lg bg-[#54B7A4] hover:bg-[#66C7B5] disabled:opacity-40 text-[#0B1117] text-xs font-semibold shrink-0"
                      >
                        Start ({proj.knowledgeCost}K)
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Truth-Grounded Evidence Ledger */}
          <div className="lg:col-span-5 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#263545] pb-2">
              <div className="flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-[#E8B65B]" />
                <h2 className="font-display text-base font-bold text-[#EEE8D8]">
                  Evidence &amp; Provenance Ledger
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#C7D1D8]">
                {state.evidenceLedger.filter((e) => e.discovered).length}/
                {state.evidenceLedger.length} Logged
              </span>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {state.evidenceLedger.map((rec) => {
                const tag = EPISTEMIC_LABEL[rec.epistemicTag];
                return (
                  <div
                    key={rec.id}
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      rec.discovered
                        ? 'bg-[#0D141D] border-[#263545]'
                        : 'bg-[#090E15] border-[#1A2532] opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#EEE8D8]">
                        {rec.id} · {rec.discovered ? rec.title : 'Undiscovered Record'}
                      </span>
                      <span className={`font-mono text-[10px] ${tag.color}`}>
                        {tag.text}
                      </span>
                    </div>
                    {rec.discovered ? (
                      <>
                        <p className="text-[#C7D1D8]">{rec.summary}</p>
                        <div className="text-[10px] font-mono text-[#9CB2C9]">
                          Source: {rec.sourceRef}
                        </div>
                      </>
                    ) : (
                      <p className="text-[#8FA0B2]">
                        Explore {rec.locationId.replace('_', ' ')} or run Remote Recon to recover record.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Act V Inheritance Endings */}
        <div className="rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263545] pb-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#EEE8D8]" />
              <h3 className="font-display text-sm font-bold text-[#EEE8D8]">
                Genesis Protocol · Civic Inheritance Charter
              </h3>
            </div>
            <span className="text-xs font-mono text-[#C7D1D8]">
              {canChooseEnding
                ? 'Ready for Ratification'
                : 'Reach Stage 5, build Genesis Assembly, or reach Day 12'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(INHERITANCE_ENDINGS) as InheritanceEndingId[]).map((eid) => {
              const ending = INHERITANCE_ENDINGS[eid];
              const isChosen = state.selectedEnding === eid;
              return (
                <div
                  key={eid}
                  className={`p-3 rounded-lg border flex flex-col justify-between space-y-3 text-xs ${
                    isChosen
                      ? 'bg-[#17302C] border-[#54B7A4]'
                      : 'bg-[#0D141D] border-[#263545]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="font-semibold text-[#EEE8D8]">{ending.title}</div>
                    <div className="text-[11px] text-[#54B7A4]">{ending.subtitle}</div>
                    <p className="text-[#C7D1D8] pt-1">{ending.summary}</p>
                  </div>
                  <button
                    onClick={() =>
                      onDispatch({ type: 'choose_inheritance_ending', endingId: eid })
                    }
                    disabled={!canChooseEnding || state.status !== 'active'}
                    className="w-full px-3 py-2 rounded-lg bg-[#1A2836] hover:bg-[#24374A] disabled:opacity-40 border border-[#32465C] text-[#EEE8D8] font-medium"
                  >
                    {isChosen ? 'Ratified' : 'Ratify Charter'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // COMMAND MODE
  const pendingProposals = state.nexus.proposals.filter((p) => p.status === 'pending');

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263545] pb-2">
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'events', label: `Decisions & Proposals (${state.events.filter((e) => !e.resolvedChoiceId).length + pendingProposals.length})` },
              { id: 'policies', label: 'Governance Charter' },
              { id: 'chronicle', label: `Chronicle & Receipts (${state.chronicle.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setCommandTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                commandTab === t.id
                  ? 'bg-[#1D2D3D] border-[#54B7A4] text-[#EEE8D8]'
                  : 'bg-[#0D141D] border-[#263545] text-[#C7D1D8] hover:text-[#EEE8D8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => onDispatch({ type: 'revoke_automation' })}
          className="px-3 py-1.5 rounded-lg bg-[#2C1A1B] hover:bg-[#3A2223] border border-[#D96B5F]/50 text-[#EEE8D8] text-xs font-semibold flex items-center gap-1.5"
        >
          <ShieldOff className="w-3.5 h-3.5 text-[#D96B5F]" />
          <span>Revoke Automation</span>
        </button>
      </div>

      {commandTab === 'events' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Event Crises Queue */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#EEE8D8] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#E8B65B]" />
              <span>North Basin Incident Ledger</span>
            </h3>

            {state.events.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#111923] border border-[#263545] text-xs text-[#C7D1D8]">
                No open Basin incidents. Repair Relay Ridge or advance days to monitor Reservoir and Basin events.
              </div>
            ) : (
              state.events.map((evt) => (
                <div
                  key={evt.id}
                  className="p-4 rounded-xl bg-[#111923] border border-[#263545] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#EEE8D8]">{evt.title}</div>
                      <div className="text-[11px] font-mono text-[#9CB2C9]">
                        Day {evt.dayTriggered} · Evidence: {evt.evidenceIds.join(', ')}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-mono ${
                        evt.resolvedChoiceId ? 'text-[#54B7A4]' : 'text-[#E8B65B]'
                      }`}
                    >
                      {evt.resolvedChoiceId ? `Resolved Day ${evt.resolvedDay}` : 'Awaiting Order'}
                    </span>
                  </div>

                  <p className="text-xs text-[#C7D1D8] leading-relaxed">{evt.summary}</p>

                  <div className="space-y-2">
                    {evt.choices.map((ch) => {
                      const chosen = evt.resolvedChoiceId === ch.id;
                      return (
                        <button
                          key={ch.id}
                          disabled={evt.resolvedChoiceId !== null}
                          onClick={() =>
                            onDispatch({
                              type: 'resolve_event',
                              eventId: evt.id,
                              choiceId: ch.id,
                            })
                          }
                          className={`w-full p-2.5 rounded-lg border text-left transition-colors ${
                            chosen
                              ? 'bg-[#17302C] border-[#54B7A4] text-[#EEE8D8]'
                              : 'bg-[#0D141D] hover:bg-[#162230] disabled:opacity-50 border-[#263545] text-[#C7D1D8]'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#EEE8D8]">{ch.label}</div>
                          <div className="text-[11px] text-[#9CB2C9] mt-0.5">{ch.summary}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* NEXUS Proposal Review Deck */}
          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#EEE8D8] flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#54B7A4]" />
              <span>NEXUS Proposal Review</span>
            </h3>

            {state.nexus.proposals.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#111923] border border-[#263545] text-xs text-[#C7D1D8]">
                No NEXUS proposals queued. Consult NEXUS during crises such as &ldquo;The Reservoir Ledger&rdquo; to inspect bounded plans before granting authority.
              </div>
            ) : (
              state.nexus.proposals.map((prop) => {
                const amendDay = amendDayMap[prop.id] ?? Math.max(state.day + 1, prop.expiresOnDay - 2);
                return (
                  <div
                    key={prop.id}
                    className="p-4 rounded-xl bg-[#111923] border border-[#263545] space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#263545] pb-2">
                      <div>
                        <div className="text-sm font-bold text-[#EEE8D8]">
                          {prop.id} · {prop.title}
                        </div>
                        <div className="text-[11px] font-mono text-[#54B7A4]">
                          Evidence Cited: {prop.evidenceIds.join(', ')}
                        </div>
                      </div>
                      <span className="font-mono uppercase text-[11px] text-[#E8B65B]">
                        {prop.status}
                      </span>
                    </div>

                    <p className="text-[#C7D1D8] leading-relaxed">{prop.summary}</p>

                    <div className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] space-y-1 text-[11px]">
                      <div className="text-[#EEE8D8]">
                        Expected Benefit: {prop.expectedBenefit}
                      </div>
                      <div className="text-[#C7D1D8]">
                        Cohorts: {prop.affectedCohorts.join(', ')} · Horizon: {prop.forecastWindowDays}d
                      </div>
                      <div className="text-[#E8B65B]">
                        Uncertainty: {prop.uncertaintyNote}
                      </div>
                      <div className="text-[#9CB2C9]">
                        Scope: {prop.scopeSummary} (Expires Day {prop.expiresOnDay})
                      </div>
                      <div className="text-[#D96B5F]">
                        Rollback Trigger: {prop.rollbackTrigger}
                      </div>
                    </div>

                    {prop.status === 'pending' && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-[11px] text-[#C7D1D8]">
                          <label htmlFor={`amend-${prop.id}`}>Shorten Expiry Day:</label>
                          <input
                            id={`amend-${prop.id}`}
                            type="number"
                            min={state.day + 1}
                            max={prop.expiresOnDay}
                            value={amendDay}
                            onChange={(e) =>
                              setAmendDayMap((m) => ({
                                ...m,
                                [prop.id]: Number(e.target.value) || state.day + 1,
                              }))
                            }
                            className="w-16 px-2 py-1 rounded bg-[#0D141D] border border-[#263545] font-mono text-[#EEE8D8]"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            onClick={() => onDispatch({ type: 'authorize_plan', proposalId: prop.id })}
                            className="px-2.5 py-2 rounded-lg bg-[#54B7A4] hover:bg-[#66C7B5] text-[#0B1117] font-semibold"
                          >
                            Approve Plan
                          </button>
                          <button
                            onClick={() =>
                              onDispatch({
                                type: 'amend_plan',
                                proposalId: prop.id,
                                shortenedExpiryDay: amendDay,
                                keepHumanOverride: true,
                              })
                            }
                            className="px-2.5 py-2 rounded-lg bg-[#E8B65B] hover:bg-[#F0C473] text-[#111923] font-semibold"
                          >
                            Amend Scope
                          </button>
                          <button
                            onClick={() => onDispatch({ type: 'reject_plan', proposalId: prop.id })}
                            className="px-2.5 py-2 rounded-lg bg-[#1A2634] hover:bg-[#263545] border border-[#32465C] text-[#EEE8D8] font-medium"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {commandTab === 'policies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {state.policies.map((pol) => (
            <div
              key={pol.id}
              className="p-4 rounded-xl bg-[#111923] border border-[#263545] space-y-2 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#EEE8D8]">{pol.label}</div>
                  <div className="text-[11px] font-mono text-[#9CB2C9]">
                    Scope: {pol.scope} · Expires Day {pol.expiryDay}
                  </div>
                </div>
                <button
                  onClick={() =>
                    onDispatch({
                      type: 'set_policy',
                      policyId: pol.id,
                      active: !pol.active,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    pol.active
                      ? 'bg-[#54B7A4] text-[#0B1117]'
                      : 'bg-[#1A2634] text-[#C7D1D8] border border-[#32465C]'
                  }`}
                >
                  {pol.active ? 'Enacted' : 'Enact'}
                </button>
              </div>
              <p className="text-[#C7D1D8]">{pol.description}</p>
              <div className="text-[11px] text-[#E8B65B]">
                Rollback: {pol.rollbackCondition}
              </div>
            </div>
          ))}
        </div>
      )}

      {commandTab === 'chronicle' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-2.5">
            <div className="flex items-center gap-2 border-b border-[#263545] pb-2">
              <BookOpen className="w-4 h-4 text-[#54B7A4]" />
              <h3 className="font-display text-sm font-bold text-[#EEE8D8]">
                Campaign Chronicle
              </h3>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {state.chronicle.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] text-xs space-y-1"
                >
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-[#EEE8D8]">{entry.title}</span>
                    <span className="font-mono text-[10px] text-[#9CB2C9]">
                      Day {entry.day}
                    </span>
                  </div>
                  <p className="text-[#C7D1D8]">{entry.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#263545] pb-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#E8B65B]" />
                <h3 className="font-display text-sm font-bold text-[#EEE8D8]">
                  Deterministic Action Receipts
                </h3>
              </div>
              <span className="font-mono text-[10px] text-[#9CB2C9]">
                Cursor {state.rngCursor}
              </span>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {state.receipts.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] text-[11px] font-mono space-y-1"
                >
                  <div className="flex justify-between text-[#EEE8D8]">
                    <span>
                      Day {r.day} · {r.label}
                    </span>
                    <span className="text-[#54B7A4]">{r.postChecksum.slice(0, 8)}</span>
                  </div>
                  <div className="text-[#9CB2C9]">
                    Pre {r.preChecksum.slice(0, 8)} &rarr; Post {r.postChecksum.slice(0, 8)}
                    {r.evidenceIds.length > 0 ? ` · Cite: ${r.evidenceIds.join(',')}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
