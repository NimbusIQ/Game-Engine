import { canonicalStringify, fnv1aHex, sha256Hex } from '../truthLayer/hash';
import {
  getTruthLayerRecordById,
  getTruthLayerShortHash,
  isTruthLayerBridgeEligible,
} from '../truthLayer/registry';
import {
  buildCombinedEventDeck,
  CONTENT_VERSION,
  INITIAL_CITIES,
  MAX_CAMPAIGN_YEARS,
  MAX_DIRECTIVES_PER_YEAR,
  RULESET_VERSION,
  STRATEGIC_PROJECTS,
  VALKAR_MOVES,
} from './content';
import {
  Action,
  CheckpointHash,
  GameCommand,
  Metrics,
  RecordedCommand,
  ReplayManifest,
  ResourceKey,
  Resources,
  ScenarioId,
  WorldState,
} from './types';

/**
 * Pure deterministic Mulberry32 PRNG step driven solely by (seed, rngCursor).
 * Zero Math.random() calls are permitted inside the kernel.
 */
export function nextDeterministicFloat(seed: number, cursor: number): { value: number; nextCursor: number } {
  const mixed = (seed ^ Math.imul(cursor + 1, 0x9e3779b9)) >>> 0;
  let t = (mixed + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextCursor: cursor + 1 };
}

export function nextDeterministicInt(seed: number, cursor: number, maxExclusive: number): { index: number; nextCursor: number } {
  const { value, nextCursor } = nextDeterministicFloat(seed, cursor);
  const index = maxExclusive <= 0 ? 0 : Math.floor(value * maxExclusive);
  return { index, nextCursor };
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function applyResourceDelta(base: Resources, delta: Partial<Resources>): Resources {
  return {
    treasury: Math.max(0, Math.round(base.treasury + (delta.treasury ?? 0))),
    population: Math.max(0, Math.round(base.population + (delta.population ?? 0))),
    food: Math.max(0, Math.round(base.food + (delta.food ?? 0))),
    water: Math.max(0, Math.round(base.water + (delta.water ?? 0))),
    energy: Math.max(0, Math.round(base.energy + (delta.energy ?? 0))),
  };
}

function applyMetricDelta(base: Metrics, delta: Partial<Metrics>): Metrics {
  return {
    stability: clamp(base.stability + (delta.stability ?? 0), 0, 100),
    loyalty: clamp(base.loyalty + (delta.loyalty ?? 0), 0, 100),
    economy: clamp(base.economy + (delta.economy ?? 0), 0, 100),
    technology: clamp(base.technology + (delta.technology ?? 0), 0, 100),
    military: clamp(base.military + (delta.military ?? 0), 0, 100),
  };
}

export function computeWorldChecksum(state: Omit<WorldState, 'stateChecksum'>): string {
  const hashable = {
    rulesetVersion: state.rulesetVersion,
    contentVersion: state.contentVersion,
    scenarioId: state.scenarioId,
    seed: state.seed,
    rngCursor: state.rngCursor,
    year: state.year,
    directivesUsedThisYear: state.directivesUsedThisYear,
    status: state.status,
    resources: state.resources,
    metrics: state.metrics,
    cities: state.cities,
    completedOneTimeProjects: state.completedOneTimeProjects,
    appliedTruthLayerIds: state.appliedTruthLayerIds,
    projectCooldowns: state.projectCooldowns,
    valkar: state.valkar,
    activeEventId: state.activeEvent?.id ?? null,
    commandCount: state.commandHistory.length,
  };
  return fnv1aHex(canonicalStringify(hashable));
}

export async function computeWorldSha256(state: WorldState): Promise<string> {
  const { stateChecksum: _ignored, log: _logIgnored, ...core } = state;
  return sha256Hex(canonicalStringify(core));
}

function finalizeState(draft: Omit<WorldState, 'stateChecksum'>): WorldState {
  const stateChecksum = computeWorldChecksum(draft);
  return {
    ...draft,
    stateChecksum,
  };
}

export const CAMPAIGN_SCENARIOS: ReadonlyArray<{
  id: ScenarioId;
  label: string;
  summary: string;
}> = [
  {
    id: 'standard',
    label: 'Standard Mandate',
    summary: 'Balanced hydrological reserves and moderate Valkar frontier tension.',
  },
  {
    id: 'arid_crisis',
    label: 'Arid Basin Crisis',
    summary: 'Severe initial water and food scarcity; prioritizes Aqua Grid & Chaco hydro-engineering.',
  },
  {
    id: 'valkar_escalation',
    label: 'Valkar Escalation',
    summary: 'Valkar begins mobilized at 68 military and 64% border tension.',
  },
];

export function createInitialState(seed = 4242, scenarioId: ScenarioId = 'standard'): WorldState {
  const cleanSeed = Math.floor(Math.abs(Number(seed) || 4242)) || 4242;
  const startingResources: Resources =
    scenarioId === 'arid_crisis'
      ? { treasury: 110, population: 95, food: 55, water: 48, energy: 75 }
      : scenarioId === 'valkar_escalation'
      ? { treasury: 130, population: 100, food: 80, water: 80, energy: 85 }
      : { treasury: 120, population: 100, food: 85, water: 85, energy: 80 };

  const startingMetrics: Metrics =
    scenarioId === 'arid_crisis'
      ? { stability: 64, loyalty: 64, economy: 56, technology: 36, military: 46 }
      : scenarioId === 'valkar_escalation'
      ? { stability: 68, loyalty: 70, economy: 58, technology: 36, military: 54 }
      : { stability: 72, loyalty: 68, economy: 60, technology: 34, military: 48 };

  const startingValkar =
    scenarioId === 'valkar_escalation'
      ? {
          name: 'Valkar Dominion',
          treasury: 130,
          military: 68,
          technology: 44,
          aggression: 62,
          diplomacyTension: 64,
          lastMoveId: 'initial_posture',
          lastMoveLabel: 'Forward Armor Massing',
        }
      : {
          name: 'Valkar Dominion',
          treasury: 115,
          military: 56,
          technology: 38,
          aggression: 42,
          diplomacyTension: 46,
          lastMoveId: 'initial_posture',
          lastMoveLabel: 'Frontier Garrisoned',
        };

  const base: Omit<WorldState, 'stateChecksum'> = {
    rulesetVersion: RULESET_VERSION,
    contentVersion: CONTENT_VERSION,
    scenarioId,
    seed: cleanSeed,
    rngCursor: 0,
    year: 1,
    maxYears: MAX_CAMPAIGN_YEARS,
    directivesUsedThisYear: 0,
    maxDirectivesPerYear: MAX_DIRECTIVES_PER_YEAR,
    status: 'active',
    outcomeReason: null,
    empireName: 'Aurion Imperium',
    resources: startingResources,
    lastAnnualNet: {
      treasury: 0,
      population: 0,
      food: 0,
      water: 0,
      energy: 0,
    },
    metrics: startingMetrics,
    cities: INITIAL_CITIES.map((c) => ({ ...c, annualYield: { ...c.annualYield } })),
    completedOneTimeProjects: [],
    appliedTruthLayerIds: [],
    projectCooldowns: {},
    valkar: startingValkar,
    activeEvent: null,
    commandHistory: [],
    log: [
      {
        year: 1,
        kind: 'outcome',
        title: `Aurion Mandate Initialized (${scenarioId})`,
        detail: `Campaign Year 01 begins under deterministic seed ${cleanSeed}. Authorize up to 3 strategic directives before advancing the year.`,
        checksum: 'init',
      },
    ],
  };

  const finalized = finalizeState(base);
  finalized.log[0].checksum = finalized.stateChecksum;
  return finalized;
}

export function getActionById(actionId: string): Action | undefined {
  return STRATEGIC_PROJECTS.find((p) => p.id === actionId);
}

export function isActionAffordable(state: WorldState, action: Action): boolean {
  const keys: ResourceKey[] = ['treasury', 'population', 'food', 'water', 'energy'];
  return keys.every((key) => state.resources[key] >= (action.cost[key] ?? 0));
}

export function getActionIneligibilityReason(state: WorldState, action: Action): string | null {
  if (state.status !== 'active') return 'Campaign has already concluded.';
  if (state.directivesUsedThisYear >= state.maxDirectivesPerYear) {
    return 'Year directive quota (3/3) exhausted. Advance Year.';
  }
  if (!action.repeatable && state.completedOneTimeProjects.includes(action.id)) {
    return 'Permanent strategic project already constructed.';
  }
  const cooldown = state.projectCooldowns[action.id] ?? 0;
  if (cooldown > 0) {
    return `Cooling down (${cooldown} yr remaining).`;
  }
  if (action.minTech !== undefined && state.metrics.technology < action.minTech) {
    return `Requires Technology ${action.minTech} (current ${state.metrics.technology}).`;
  }
  if (!isActionAffordable(state, action)) {
    const missing = (['treasury', 'water', 'energy', 'food'] as ResourceKey[])
      .filter((k) => state.resources[k] < (action.cost[k] ?? 0))
      .map((k) => `${k} (${action.cost[k]})`);
    return `Insufficient ${missing.join(', ')}.`;
  }
  return null;
}

export function getEligibleActionIds(state: WorldState): string[] {
  return STRATEGIC_PROJECTS.filter((action) => getActionIneligibilityReason(state, action) === null).map(
    (action) => action.id
  );
}

export function dispatchCommand(state: WorldState, command: GameCommand): WorldState {
  if (state.status !== 'active') {
    return state;
  }

  const recorded: RecordedCommand = {
    index: state.commandHistory.length,
    year: state.year,
    command,
  };

  if (command.type === 'AUTHORIZE_DIRECTIVE') {
    const action = getActionById(command.actionId);
    if (!action) return state;
    if (getActionIneligibilityReason(state, action) !== null) return state;

    // Deduct costs & apply immediate effects
    let nextResources: Resources = {
      treasury: Math.max(0, state.resources.treasury - (action.cost.treasury ?? 0)),
      population: Math.max(0, state.resources.population - (action.cost.population ?? 0)),
      food: Math.max(0, state.resources.food - (action.cost.food ?? 0)),
      water: Math.max(0, state.resources.water - (action.cost.water ?? 0)),
      energy: Math.max(0, state.resources.energy - (action.cost.energy ?? 0)),
    };
    nextResources = applyResourceDelta(nextResources, action.resourceDelta);

    const nextMetrics = applyMetricDelta(state.metrics, action.metricDelta);

    // Apply city upgrades & annual yield bonuses
    const nextCities = state.cities.map((city) => {
      if (action.targetCityId && city.id === action.targetCityId && action.annualYieldBonus) {
        return {
          ...city,
          level: city.level + 1,
          annualYield: {
            treasury: (city.annualYield.treasury ?? 0) + (action.annualYieldBonus.treasury ?? 0),
            food: (city.annualYield.food ?? 0) + (action.annualYieldBonus.food ?? 0),
            water: (city.annualYield.water ?? 0) + (action.annualYieldBonus.water ?? 0),
            energy: (city.annualYield.energy ?? 0) + (action.annualYieldBonus.energy ?? 0),
          },
        };
      }
      return city;
    });

    const nextCompleted = action.repeatable
      ? state.completedOneTimeProjects
      : [...state.completedOneTimeProjects, action.id];

    const nextCooldowns = { ...state.projectCooldowns };
    if (action.cooldownYears) {
      nextCooldowns[action.id] = action.cooldownYears;
    }

    // Diplomatic accord also relaxes Valkar tension deterministically
    const nextValkar =
      action.id === 'enclave_treaty'
        ? {
            ...state.valkar,
            diplomacyTension: clamp(state.valkar.diplomacyTension - 12, 0, 100),
            aggression: clamp(state.valkar.aggression - 6, 0, 100),
          }
        : state.valkar;

    const draft: Omit<WorldState, 'stateChecksum'> = {
      ...state,
      directivesUsedThisYear: state.directivesUsedThisYear + 1,
      resources: nextResources,
      metrics: nextMetrics,
      cities: nextCities,
      completedOneTimeProjects: nextCompleted,
      projectCooldowns: nextCooldowns,
      valkar: nextValkar,
      commandHistory: [...state.commandHistory, recorded],
      log: state.log,
    };

    const tempChecksum = computeWorldChecksum(draft);
    draft.log = [
      {
        year: state.year,
        kind: 'directive' as const,
        title: `Directive Authorized: ${action.name}`,
        detail: `${action.category.toUpperCase()} · ${action.description}`,
        checksum: tempChecksum,
      },
      ...state.log,
    ].slice(0, 60);

    return finalizeState(draft);
  }

  if (command.type === 'APPLY_TRUTHLAYER_PRECEDENT') {
    const record = getTruthLayerRecordById(command.recordId);
    if (!record || !isTruthLayerBridgeEligible(record) || !record.sovereignBridge) {
      // Epistemic Trust Layer Gate: reject unverified, unknown, or fictionalized records cleanly
      return state;
    }
    if (state.appliedTruthLayerIds.includes(record.id)) {
      return state;
    }

    const mod = record.sovereignBridge;
    const nextResources = applyResourceDelta(state.resources, mod.resourceDelta);
    const nextMetrics = applyMetricDelta(state.metrics, mod.metricDelta);
    const shortHash = getTruthLayerShortHash(record);

    const draft: Omit<WorldState, 'stateChecksum'> = {
      ...state,
      resources: nextResources,
      metrics: nextMetrics,
      appliedTruthLayerIds: [...state.appliedTruthLayerIds, record.id],
      activeEvent: {
        id: mod.eventId,
        title: mod.eventTitle,
        summary: mod.eventSummary,
        severity: 'truthlayer',
        resourceDelta: mod.resourceDelta,
        metricDelta: mod.metricDelta,
        truthLayerSource: {
          recordId: record.id,
          provenance: record.provenance,
          archiveReference: record.archiveReference,
          shortHash,
        },
      },
      commandHistory: [...state.commandHistory, recorded],
      log: state.log,
    };

    const tempChecksum = computeWorldChecksum(draft);
    draft.log = [
      {
        year: state.year,
        kind: 'truthlayer' as const,
        title: `Trust Layer Precedent Applied: ${mod.eventTitle}`,
        detail: `${record.archiveReference} (${record.provenance} · #${shortHash.slice(0, 8)})`,
        checksum: tempChecksum,
      },
      ...state.log,
    ].slice(0, 60);

    return finalizeState(draft);
  }

  // ADVANCE_YEAR
  return resolveAdvanceYear(state, recorded);
}

function resolveAdvanceYear(state: WorldState, recorded: RecordedCommand): WorldState {
  let cursor = state.rngCursor;
  const eventDeck = buildCombinedEventDeck();

  // 1. Seeded Valkar Dominion AI decision
  const valkarRoll = nextDeterministicInt(state.seed, cursor, VALKAR_MOVES.length);
  cursor = valkarRoll.nextCursor;
  const valkarMove = VALKAR_MOVES[valkarRoll.index];

  // Deterrence reduces Valkar raid pressure if Aurion military is strong
  const deterrenceFactor = state.metrics.military >= state.valkar.military ? 0.5 : 1.0;

  // 2. Seeded Event Deck card
  const eventRoll = nextDeterministicInt(state.seed, cursor, eventDeck.length);
  cursor = eventRoll.nextCursor;
  const drawnEvent = eventDeck[eventRoll.index];

  // 3. Annual City Production vs Demographic Consumption
  const prod: Resources = { treasury: 0, population: 0, food: 0, water: 0, energy: 0 };
  for (const city of state.cities) {
    prod.treasury += city.annualYield.treasury ?? 0;
    prod.food += city.annualYield.food ?? 0;
    prod.water += city.annualYield.water ?? 0;
    prod.energy += city.annualYield.energy ?? 0;
  }
  // Economy score scales treasury yield modestly
  prod.treasury += Math.round(state.metrics.economy * 0.15);

  const popFactor = Math.max(0.4, state.resources.population / 100);
  const consumption: Resources = {
    treasury: 10 + Math.round(state.metrics.military * 0.12),
    population: 0,
    food: Math.round(24 * popFactor),
    water: Math.round(22 * popFactor),
    energy: Math.round(18 * popFactor),
  };

  let nextResources: Resources = {
    treasury: Math.max(0, state.resources.treasury + prod.treasury - consumption.treasury),
    population: state.resources.population,
    food: Math.max(0, state.resources.food + prod.food - consumption.food),
    water: Math.max(0, state.resources.water + prod.water - consumption.water),
    energy: Math.max(0, state.resources.energy + prod.energy - consumption.energy),
  };

  // Apply Valkar move deltas (scaled by deterrence on negative hits)
  const scaledValkarResDelta: Partial<Resources> = {
    treasury: Math.round((valkarMove.aurionResourceDelta.treasury ?? 0) * ( (valkarMove.aurionResourceDelta.treasury ?? 0) < 0 ? deterrenceFactor : 1)),
    food: Math.round((valkarMove.aurionResourceDelta.food ?? 0) * ( (valkarMove.aurionResourceDelta.food ?? 0) < 0 ? deterrenceFactor : 1)),
    water: Math.round((valkarMove.aurionResourceDelta.water ?? 0) * ( (valkarMove.aurionResourceDelta.water ?? 0) < 0 ? deterrenceFactor : 1)),
    energy: Math.round((valkarMove.aurionResourceDelta.energy ?? 0) * ( (valkarMove.aurionResourceDelta.energy ?? 0) < 0 ? deterrenceFactor : 1)),
  };
  nextResources = applyResourceDelta(nextResources, scaledValkarResDelta);

  // Apply drawn event deltas
  nextResources = applyResourceDelta(nextResources, drawnEvent.resourceDelta);

  let nextMetrics = applyMetricDelta(state.metrics, valkarMove.aurionMetricDelta);
  nextMetrics = applyMetricDelta(nextMetrics, drawnEvent.metricDelta);

  // Resource scarcity pressure vs surplus growth
  const deficits: string[] = [];
  if (nextResources.food < 15) {
    deficits.push('Food');
    nextMetrics = applyMetricDelta(nextMetrics, { stability: -8, loyalty: -7 });
    nextResources.population = Math.max(10, nextResources.population - 5);
  }
  if (nextResources.water < 15) {
    deficits.push('Water');
    nextMetrics = applyMetricDelta(nextMetrics, { stability: -9, economy: -5 });
    nextResources.population = Math.max(10, nextResources.population - 4);
  }
  if (nextResources.energy < 12) {
    deficits.push('Energy');
    nextMetrics = applyMetricDelta(nextMetrics, { economy: -6, technology: -3 });
  }
  if (deficits.length === 0 && nextResources.food >= 40 && nextResources.water >= 40) {
    nextResources.population += 3;
    nextMetrics = applyMetricDelta(nextMetrics, { stability: 1, loyalty: 1 });
  }

  const annualNet: Resources = {
    treasury: nextResources.treasury - state.resources.treasury,
    population: nextResources.population - state.resources.population,
    food: nextResources.food - state.resources.food,
    water: nextResources.water - state.resources.water,
    energy: nextResources.energy - state.resources.energy,
  };

  // Decrement project cooldowns
  const nextCooldowns: Record<string, number> = {};
  for (const [k, v] of Object.entries(state.projectCooldowns)) {
    if (v > 1) nextCooldowns[k] = v - 1;
  }

  // Update Valkar Dominion
  const nextValkar = {
    ...state.valkar,
    treasury: Math.max(0, state.valkar.treasury + 10 + (valkarMove.valkarDelta.treasury ?? 0)),
    military: clamp(state.valkar.military + (valkarMove.valkarDelta.military ?? 0), 10, 100),
    technology: clamp(state.valkar.technology + (valkarMove.valkarDelta.technology ?? 0), 10, 100),
    aggression: clamp(state.valkar.aggression + valkarMove.aggressionDelta, 0, 100),
    diplomacyTension: clamp(state.valkar.diplomacyTension + valkarMove.tensionDelta, 0, 100),
    lastMoveId: valkarMove.id,
    lastMoveLabel: valkarMove.label,
  };

  // Determine next year and campaign outcome
  const nextYear = state.year + 1;
  let status = state.status;
  let outcomeReason: string | null = state.outcomeReason;

  if (nextMetrics.stability <= 10 || nextMetrics.loyalty <= 10 || nextResources.population <= 15) {
    status = 'failed_collapse';
    outcomeReason = 'Internal institutional collapse: Stability, Loyalty, or Population fell below sovereign survival threshold.';
  } else if (nextValkar.diplomacyTension >= 95 && nextMetrics.military + 20 < nextValkar.military) {
    status = 'failed_conquest';
    outcomeReason = 'Valkar Dominion overwhelmed frontier defenses during maximum diplomatic rupture.';
  } else if (state.year >= state.maxYears) {
    const compositeScore =
      (nextMetrics.stability + nextMetrics.loyalty + nextMetrics.economy + nextMetrics.technology + nextMetrics.military) / 5;
    if (nextValkar.diplomacyTension <= 35 && compositeScore >= 60) {
      status = 'victory_accord';
      outcomeReason = `Year 20 Sovereign Accord Victory: Aurion preserved balanced infrastructure and stabilized Valkar frontier tension (${nextValkar.diplomacyTension}%).`;
    } else if (compositeScore >= 55) {
      status = 'victory_hegemony';
      outcomeReason = `Year 20 Sovereign Resilience Victory: Aurion Imperium completed the 20-year mandate with composite index ${Math.round(compositeScore)}/100.`;
    } else {
      status = 'failed_collapse';
      outcomeReason = `Year 20 Mandate Shortfall: Composite institutional readiness (${Math.round(compositeScore)}/100) remained below sovereign benchmark.`;
    }
  }

  const finalYearValue = status === 'active' ? nextYear : state.year;

  const draft: Omit<WorldState, 'stateChecksum'> = {
    ...state,
    rngCursor: cursor,
    year: finalYearValue,
    directivesUsedThisYear: 0,
    status,
    outcomeReason,
    resources: nextResources,
    lastAnnualNet: annualNet,
    metrics: nextMetrics,
    projectCooldowns: nextCooldowns,
    valkar: nextValkar,
    activeEvent: drawnEvent,
    commandHistory: [...state.commandHistory, recorded],
    log: state.log,
  };

  const stepChecksum = computeWorldChecksum(draft);
  const newLogs = [
    {
      year: state.year,
      kind: (drawnEvent.severity === 'truthlayer' ? 'truthlayer' : 'event') as 'truthlayer' | 'event',
      title: `Year ${String(state.year).padStart(2, '0')} Event: ${drawnEvent.title}`,
      detail: drawnEvent.summary,
      checksum: stepChecksum,
    },
    {
      year: state.year,
      kind: 'valkar' as const,
      title: `Valkar Move: ${valkarMove.label}`,
      detail: `${valkarMove.detail}${deficits.length ? ` Scarcity alert: ${deficits.join(', ')}.` : ''}`,
      checksum: stepChecksum,
    },
    ...(status !== 'active' && outcomeReason
      ? [
          {
            year: state.year,
            kind: 'outcome' as const,
            title: status.startsWith('victory') ? 'Campaign Victory Achieved' : 'Campaign Mandate Failed',
            detail: outcomeReason,
            checksum: stepChecksum,
          },
        ]
      : []),
  ];

  draft.log = [...newLogs, ...state.log].slice(0, 60);
  return finalizeState(draft);
}

/**
 * Replays an entire campaign from Year 1 using (seed, ordered command stream) and verifies
 * every year checkpoint via Web Crypto SHA-256 against the provided checkpoints (if any).
 */
export async function replayAndVerifyCampaign(
  seed: number,
  commands: RecordedCommand[],
  expectedCheckpoints?: CheckpointHash[],
  scenarioId: ScenarioId = 'standard'
): Promise<{
  finalState: WorldState;
  checkpoints: CheckpointHash[];
  allMatched: boolean;
  mismatchedYears: number[];
}> {
  let state = createInitialState(seed, scenarioId);
  const checkpoints: CheckpointHash[] = [
    {
      year: state.year,
      rngCursor: state.rngCursor,
      quickHash: state.stateChecksum,
      sha256: await computeWorldSha256(state),
    },
  ];

  for (const entry of commands) {
    const prevYear = state.year;
    state = dispatchCommand(state, entry.command);
    if (entry.command.type === 'ADVANCE_YEAR' || state.year !== prevYear || state.status !== 'active') {
      checkpoints.push({
        year: state.year,
        rngCursor: state.rngCursor,
        quickHash: state.stateChecksum,
        sha256: await computeWorldSha256(state),
      });
    }
  }

  const mismatchedYears: number[] = [];
  if (expectedCheckpoints && expectedCheckpoints.length > 0) {
    const len = Math.max(expectedCheckpoints.length, checkpoints.length);
    for (let i = 0; i < len; i++) {
      const exp = expectedCheckpoints[i];
      const act = checkpoints[i];
      if (!exp || !act || exp.sha256 !== act.sha256 || exp.quickHash !== act.quickHash) {
        mismatchedYears.push(exp?.year ?? act?.year ?? i + 1);
      }
    }
  }

  return {
    finalState: state,
    checkpoints,
    allMatched: mismatchedYears.length === 0,
    mismatchedYears,
  };
}

export async function rewindCampaignToYear(
  seed: number,
  scenarioId: ScenarioId,
  commands: RecordedCommand[],
  targetYear: number
): Promise<WorldState> {
  const truncated = commands.filter((c) => c.year < targetYear);
  const result = await replayAndVerifyCampaign(seed, truncated, undefined, scenarioId);
  return result.finalState;
}

export async function buildReplayManifest(state: WorldState): Promise<ReplayManifest> {
  const verification = await replayAndVerifyCampaign(
    state.seed,
    state.commandHistory,
    undefined,
    state.scenarioId
  );
  return {
    manifestVersion: '1.0',
    rulesetVersion: state.rulesetVersion,
    contentVersion: state.contentVersion,
    scenarioId: state.scenarioId,
    seed: state.seed,
    finalYear: state.year,
    finalRngCursor: state.rngCursor,
    finalStateChecksum: state.stateChecksum,
    commands: state.commandHistory,
    checkpoints: verification.checkpoints,
  };
}
