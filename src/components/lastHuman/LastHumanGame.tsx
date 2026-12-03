import React, { useState } from 'react';
import {
  Activity,
  Bot,
  ChevronRight,
  Compass,
  Download,
  FlaskConical,
  LayoutGrid,
  Play,
  RotateCcw,
  ShieldAlert,
  StepBack,
  Terminal,
  Upload,
} from 'lucide-react';
import { BACKGROUND_BONUSES, INHERITANCE_ENDINGS } from '../../game/lastHuman/content';
import {
  computeLastHumanSha256,
  createInitialLastHumanState,
  exportLastHumanSave,
  importLastHumanSave,
  rewindLastHumanToDay,
  transitionLastHuman,
} from '../../game/lastHuman/engine';
import {
  DifficultyLevel,
  GameCommand,
  GameMode,
  LastHumanState,
  ResourceKey,
  SurvivorBackground,
} from '../../game/lastHuman/types';
import { soundFx } from '../../services/audioSynth';
import { CommandLabView } from './CommandLabView';
import { FieldModeView } from './FieldModeView';
import { SettlementModeView } from './SettlementModeView';

interface LastHumanGameProps {
  gameState: LastHumanState;
  onGameStateChange: (next: LastHumanState) => void;
}

const RESOURCE_META: ReadonlyArray<{ key: ResourceKey; label: string; accent: string }> = [
  { key: 'food', label: 'Food', accent: 'text-[#8BA87B]' },
  { key: 'water', label: 'Water', accent: 'text-[#54B7A4]' },
  { key: 'energy', label: 'Energy', accent: 'text-[#E8B65B]' },
  { key: 'materials', label: 'Materials', accent: 'text-[#EEE8D8]' },
  { key: 'medicine', label: 'Medicine', accent: 'text-[#D96B5F]' },
  { key: 'knowledge', label: 'Knowledge', accent: 'text-[#9CB2C9]' },
];

export const LastHumanGame: React.FC<LastHumanGameProps> = ({
  gameState,
  onGameStateChange,
}) => {
  const [mode, setMode] = useState<GameMode>('field');
  const [nexusOpen, setNexusOpen] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState<boolean>(false);
  const [saveInputText, setSaveInputText] = useState<string>('');
  const [shaPreview, setShaPreview] = useState<string | null>(null);
  const [nexusQuestion, setNexusQuestion] = useState<string>('');
  const [nexusLoading, setNexusLoading] = useState<boolean>(false);
  const [geminiBriefing, setGeminiBriefing] = useState<{
    epistemicTag: string;
    headline: string;
    body: string;
    citedEvidenceIds: string[];
    uncertainty: string;
  } | null>(null);

  const [newSeedInput, setNewSeedInput] = useState<number>(gameState.seed);
  const [newDifficulty, setNewDifficulty] = useState<DifficultyLevel>(gameState.difficulty);
  const [newBackground, setNewBackground] = useState<SurvivorBackground>(
    gameState.survivor.background
  );

  const dispatch = (cmd: GameCommand) => {
    const res = transitionLastHuman(gameState, cmd);
    if (res.rejectedReason) {
      setFeedback(res.rejectedReason);
      return;
    }
    setFeedback(null);
    onGameStateChange(res.state);
    soundFx.playPowerup();
  };

  const handleRewindOneDay = () => {
    if (gameState.day <= 1) {
      onGameStateChange(
        createInitialLastHumanState(
          gameState.seed,
          gameState.difficulty,
          gameState.survivor.background
        )
      );
      setFeedback('Rewound to Day 1 Shelter Threshold.');
      return;
    }
    const rewound = rewindLastHumanToDay(
      gameState.seed,
      gameState.difficulty,
      gameState.survivor.background,
      gameState.commandHistory,
      gameState.day - 1
    );
    onGameStateChange(rewound);
    setFeedback(`Rewound to Day ${rewound.day} (${rewound.stateChecksum.slice(0, 8)}).`);
  };

  const handleStartNewCampaign = () => {
    const fresh = createInitialLastHumanState(newSeedInput, newDifficulty, newBackground);
    onGameStateChange(fresh);
    setGeminiBriefing(null);
    setFeedback(`Started fresh campaign (Seed ${fresh.seed}, ${BACKGROUND_BONUSES[newBackground].label}).`);
    setMode('field');
  };

  const handleExportSave = async () => {
    const envelope = exportLastHumanSave(gameState);
    const sha = await computeLastHumanSha256(gameState);
    setShaPreview(sha);
    setSaveInputText(JSON.stringify(envelope, null, 2));
    setSaveModalOpen(true);
  };

  const handleImportSave = () => {
    const result = importLastHumanSave(saveInputText);
    if (!result.state) {
      setFeedback(result.error || 'Could not import save JSON.');
      return;
    }
    onGameStateChange(result.state);
    setSaveModalOpen(false);
    setFeedback(
      result.verified
        ? `Imported Day ${result.state.day} save with matching deterministic checksum.`
        : `Imported Day ${result.state.day} save (checksum mismatch noted).`
    );
  };

  const handleAskGeminiCompanion = async () => {
    setNexusLoading(true);
    setFeedback(null);
    try {
      const snapshot = {
        day: gameState.day,
        stageLabel: gameState.stageLabel,
        weather: gameState.weather,
        resources: gameState.resources,
        nexusAuthority: gameState.nexus.authority,
        discoveredEvidence: gameState.evidenceLedger
          .filter((e) => e.discovered)
          .map((e) => ({
            id: e.id,
            title: e.title,
            epistemicTag: e.epistemicTag,
            summary: e.summary,
          })),
        openEvents: gameState.events
          .filter((ev) => !ev.resolvedChoiceId)
          .map((ev) => ({ id: ev.id, title: ev.title, summary: ev.summary })),
      };
      const resp = await fetch('/api/last-human/briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          snapshot,
          question: nexusQuestion || 'Assess water ledger conflict and settlement stability.',
        }),
      });
      if (!resp.ok) throw new Error('Gemini unavailable');
      const data = await resp.json();
      setGeminiBriefing(data);
    } catch {
      // Deterministic local NEXUS fallback preserves 100% playability without API keys
      dispatch({ type: 'ask_nexus', topic: gameState.events.length > 0 ? 'reservoir' : 'grid' });
    } finally {
      setNexusLoading(false);
    }
  };

  const openEventsCount = gameState.events.filter((e) => e.resolvedChoiceId === null).length;
  const pendingProposalsCount = gameState.nexus.proposals.filter(
    (p) => p.status === 'pending'
  ).length;

  return (
    <div className="space-y-4 text-[#EEE8D8]">
      {/* Top Status Band */}
      <header className="rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-3 text-xs font-mono text-[#54B7A4]">
              <span>THE LAST HUMAN · GENESIS PROTOCOL</span>
              <span className="text-[#9CB2C9]">{gameState.stageLabel}</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#EEE8D8]">
              Day {gameState.day} / {gameState.maxDays} · {gameState.weather}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1.5 rounded-lg bg-[#0D141D] border border-[#263545] font-mono text-[11px] tabular-nums text-[#C7D1D8]">
              Seed {gameState.seed} · Hash {gameState.stateChecksum.slice(0, 8)}
            </span>

            <button
              onClick={handleRewindOneDay}
              className="px-2.5 py-1.5 rounded-lg bg-[#1A2634] hover:bg-[#233245] border border-[#32465C] text-xs font-medium text-[#EEE8D8] flex items-center gap-1"
            >
              <StepBack className="w-3.5 h-3.5 text-[#E8B65B]" />
              <span>Rewind -1d</span>
            </button>

            <button
              onClick={handleExportSave}
              className="px-2.5 py-1.5 rounded-lg bg-[#1A2634] hover:bg-[#233245] border border-[#32465C] text-xs font-medium text-[#EEE8D8] flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5 text-[#54B7A4]" />
              <span>Save / Replay</span>
            </button>

            <button
              onClick={() => dispatch({ type: 'advance_day' })}
              disabled={gameState.status !== 'active'}
              className="px-4 py-1.5 rounded-lg bg-[#54B7A4] hover:bg-[#66C7B5] disabled:opacity-40 text-[#0B1117] text-xs font-bold flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Advance Day</span>
            </button>
          </div>
        </div>

        {/* 6-Resource Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {RESOURCE_META.map((r) => {
            const net =
              gameState.dailyProjectedOutput[r.key] - gameState.dailyUpkeep[r.key];
            return (
              <div
                key={r.key}
                className="px-3 py-2 rounded-lg bg-[#0D141D] border border-[#263545] flex items-center justify-between"
              >
                <div>
                  <div className="text-[11px] text-[#9CB2C9]">{r.label}</div>
                  <div className={`text-base font-mono font-bold tabular-nums ${r.accent}`}>
                    {gameState.resources[r.key]}
                  </div>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#C7D1D8]">
                  {net >= 0 ? `+${net}` : net}/d
                </span>
              </div>
            );
          })}
        </div>
      </header>

      {/* Mode Switcher Bar + NEXUS Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'field', label: 'Field', icon: Compass },
              { id: 'settlement', label: `Settlement (${gameState.buildings.length})`, icon: LayoutGrid },
              {
                id: 'command',
                label: `Command (${openEventsCount + pendingProposalsCount})`,
                icon: Terminal,
              },
              { id: 'lab', label: 'Lab & Evidence', icon: FlaskConical },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setMode(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-[#1B2C3B] border-[#54B7A4] text-[#EEE8D8]'
                    : 'bg-[#111923] border-[#263545] text-[#C7D1D8] hover:text-[#EEE8D8]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#54B7A4]' : 'text-[#9CB2C9]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => setNexusOpen((o) => !o)}
          className="px-3 py-2 rounded-lg bg-[#111923] hover:bg-[#192534] border border-[#263545] text-xs font-medium text-[#EEE8D8] flex items-center gap-1.5"
        >
          <Bot className="w-3.5 h-3.5 text-[#54B7A4]" />
          <span>{nexusOpen ? 'Hide NEXUS Companion' : 'Show NEXUS Companion'}</span>
        </button>
      </div>

      {/* Inline Feedback Notice */}
      {feedback && (
        <div className="px-4 py-2.5 rounded-lg bg-[#1C232D] border border-[#E8B65B]/50 text-xs text-[#EEE8D8] flex items-center justify-between gap-2">
          <span>{feedback}</span>
          <button
            onClick={() => setFeedback(null)}
            className="text-[11px] font-mono text-[#E8B65B] hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Campaign Outcome Banner */}
      {gameState.status !== 'active' && (
        <div
          className={`p-4 rounded-xl border space-y-2 ${
            gameState.status === 'won'
              ? 'bg-[#132925] border-[#54B7A4]'
              : 'bg-[#2B1719] border-[#D96B5F]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#EEE8D8]">
              {gameState.status === 'won' && gameState.selectedEnding
                ? `Genesis Compact Signed: ${INHERITANCE_ENDINGS[gameState.selectedEnding].title}`
                : 'North Basin Compact Dissolved'}
            </h2>
            <button
              onClick={handleStartNewCampaign}
              className="px-3.5 py-1.5 rounded-lg bg-[#EEE8D8] text-[#111923] text-xs font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Begin New Run</span>
            </button>
          </div>
          <p className="text-xs text-[#C7D1D8]">
            {gameState.status === 'won' && gameState.selectedEnding
              ? INHERITANCE_ENDINGS[gameState.selectedEnding].summary
              : gameState.failureReason}
          </p>
        </div>
      )}

      {/* Main Workspace + Collapsible NEXUS Companion */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className={nexusOpen ? 'xl:col-span-9' : 'xl:col-span-12'}>
          {mode === 'field' && (
            <FieldModeView
              state={gameState}
              onDispatch={dispatch}
              onSwitchMode={setMode}
            />
          )}
          {mode === 'settlement' && (
            <SettlementModeView
              state={gameState}
              onDispatch={dispatch}
              onSwitchMode={setMode}
            />
          )}
          {(mode === 'command' || mode === 'lab') && (
            <CommandLabView mode={mode} state={gameState} onDispatch={dispatch} />
          )}
        </div>

        {nexusOpen && (
          <aside className="xl:col-span-3 rounded-xl bg-[#111923] border border-[#263545] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#263545] pb-2.5">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#54B7A4]" />
                <h3 className="font-display text-sm font-bold text-[#EEE8D8]">
                  NEXUS Companion
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#9CB2C9]">
                {gameState.nexus.automationActive ? 'Bounded Auto' : 'Advisory Only'}
              </span>
            </div>

            {/* 3 Independent Axes */}
            <div className="space-y-2 text-xs">
              {(
                [
                  ['Competence', gameState.nexus.competence, 'bg-[#54B7A4]'],
                  ['Relationship', gameState.nexus.relationship, 'bg-[#8BA87B]'],
                  ['Authority', gameState.nexus.authority, 'bg-[#E8B65B]'],
                ] as const
              ).map(([label, val, barColor]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-[#C7D1D8]">{label}</span>
                    <span className="text-[#EEE8D8]">{val}/100</span>
                  </div>
                  <div className="h-1.5 rounded bg-[#0D141D] overflow-hidden">
                    <div className={`h-full ${barColor}`} style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Singularity / Drift Signals */}
            <div className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] space-y-1 text-[11px] font-mono tabular-nums">
              <div className="text-[#9CB2C9] flex items-center gap-1.5">
                <Activity className="w-3 h-3 text-[#E8B65B]" />
                <span>Model Integrity Signals</span>
              </div>
              <div className="flex justify-between text-[#C7D1D8]">
                <span>Opacity {gameState.nexus.singularitySignals.opacity}%</span>
                <span>Drift {gameState.nexus.singularitySignals.alignmentDrift}%</span>
              </div>
            </div>

            {/* Quick Epistemic Query */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['reservoir', 'Reservoir Check'],
                    ['grid', 'Grid Horizon'],
                    ['cohorts', 'Cohort Trust'],
                    ['governance', 'Authority Bounds'],
                  ] as const
                ).map(([topic, label]) => (
                  <button
                    key={topic}
                    onClick={() => dispatch({ type: 'ask_nexus', topic })}
                    className="px-2 py-1.5 rounded bg-[#0D141D] hover:bg-[#172330] border border-[#263545] text-[11px] text-[#C7D1D8] hover:text-[#EEE8D8] text-left"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={nexusQuestion}
                  onChange={(e) => setNexusQuestion(e.target.value)}
                  placeholder="Ask NEXUS about evidence..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#0D141D] border border-[#263545] text-xs text-[#EEE8D8] placeholder:text-[#6D7E8F]"
                />
                <button
                  onClick={handleAskGeminiCompanion}
                  disabled={nexusLoading}
                  className="px-2.5 py-1.5 rounded bg-[#54B7A4] hover:bg-[#66C7B5] disabled:opacity-40 text-[#0B1117] text-xs font-semibold shrink-0"
                >
                  {nexusLoading ? '...' : 'Ask'}
                </button>
              </div>
            </div>

            {geminiBriefing && (
              <div className="p-3 rounded-lg bg-[#142230] border border-[#54B7A4]/40 text-xs space-y-1.5">
                <div className="flex justify-between font-mono text-[10px] text-[#54B7A4]">
                  <span>{geminiBriefing.epistemicTag.replace('_', ' ').toUpperCase()}</span>
                  <span>{geminiBriefing.citedEvidenceIds.join(', ') || 'No Citations'}</span>
                </div>
                <div className="font-semibold text-[#EEE8D8]">{geminiBriefing.headline}</div>
                <p className="text-[#C7D1D8]">{geminiBriefing.body}</p>
                <div className="text-[11px] text-[#E8B65B]">
                  Uncertainty: {geminiBriefing.uncertainty}
                </div>
              </div>
            )}

            {/* Latest Deterministic Briefings */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {gameState.nexus.briefings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="p-2.5 rounded-lg bg-[#0D141D] border border-[#263545] text-xs space-y-1"
                >
                  <div className="flex justify-between gap-1 font-mono text-[10px]">
                    <span className="text-[#54B7A4]">
                      {b.author} · {b.epistemicTag.replace('_', ' ')}
                    </span>
                    <span className="text-[#9CB2C9]">Day {b.day}</span>
                  </div>
                  <div className="font-semibold text-[#EEE8D8]">{b.headline}</div>
                  <p className="text-[#C7D1D8] text-[11px] leading-relaxed">{b.body}</p>
                </div>
              ))}
            </div>

            {pendingProposalsCount > 0 && (
              <button
                onClick={() => setMode('command')}
                className="w-full px-3 py-2 rounded-lg bg-[#272115] hover:bg-[#332B1B] border border-[#E8B65B]/50 text-[#EEE8D8] text-xs font-semibold flex items-center justify-between"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#E8B65B]" />
                  <span>{pendingProposalsCount} Proposal Awaiting Review</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#E8B65B]" />
              </button>
            )}
          </aside>
        )}
      </div>

      {/* Save / Import / New Run Configuration Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-xl bg-[#111923] border border-[#263545] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#263545] pb-2.5">
              <h3 className="font-display text-base font-bold text-[#EEE8D8]">
                Deterministic Save Envelope &amp; Campaign Setup
              </h3>
              <button
                onClick={() => setSaveModalOpen(false)}
                className="text-xs font-mono text-[#C7D1D8] hover:text-[#EEE8D8]"
              >
                Close
              </button>
            </div>

            {shaPreview && (
              <div className="p-2.5 rounded bg-[#0D141D] border border-[#263545] font-mono text-[11px] text-[#54B7A4] break-all">
                SHA-256 Verification Digest: {shaPreview}
              </div>
            )}

            <textarea
              value={saveInputText}
              onChange={(e) => setSaveInputText(e.target.value)}
              rows={8}
              className="w-full p-3 rounded-lg bg-[#090E15] border border-[#263545] font-mono text-[11px] text-[#C7D1D8]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={handleImportSave}
                className="px-3.5 py-2 rounded-lg bg-[#54B7A4] hover:bg-[#66C7B5] text-[#0B1117] text-xs font-bold flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Replay &amp; Verify Save JSON</span>
              </button>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="number"
                  value={newSeedInput}
                  onChange={(e) => setNewSeedInput(Math.max(1, Number(e.target.value) || 4242))}
                  className="w-20 px-2 py-1.5 rounded bg-[#0D141D] border border-[#263545] font-mono text-[#EEE8D8]"
                />
                <select
                  value={newDifficulty}
                  onChange={(e) => setNewDifficulty(e.target.value as DifficultyLevel)}
                  className="px-2 py-1.5 rounded bg-[#0D141D] border border-[#263545] text-[#EEE8D8]"
                >
                  <option value="standard">Standard</option>
                  <option value="austere">Austere</option>
                </select>
                <select
                  value={newBackground}
                  onChange={(e) => setNewBackground(e.target.value as SurvivorBackground)}
                  className="px-2 py-1.5 rounded bg-[#0D141D] border border-[#263545] text-[#EEE8D8]"
                >
                  <option value="archivist">Archivist</option>
                  <option value="grid_engineer">Grid Engineer</option>
                  <option value="field_medic">Field Medic</option>
                </select>
                <button
                  onClick={() => {
                    handleStartNewCampaign();
                    setSaveModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#E8B65B] text-[#111923] font-semibold"
                >
                  New Campaign
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
