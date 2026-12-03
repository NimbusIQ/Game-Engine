import { canonicalStringify, fnv1aHex, sha256Hex } from '../../truthLayer/hash';
import {
  BACKGROUND_BONUSES,
  BASE_SHELTER_UPKEEP,
  BUILDING_BLUEPRINTS,
  INHERITANCE_ENDINGS,
  INITIAL_COHORTS,
  INITIAL_EVIDENCE_LEDGER,
  INITIAL_POLICIES,
  INITIAL_RESEARCH_PROJECTS,
  LAST_HUMAN_RULESET_VERSION,
  NORTH_BASIN_SITES,
  PROPOSAL_LIBRARY,
  RESERVOIR_LEDGER_EVENT,
  SEEDED_EVENT_POOL,
  STAGE_LABELS,
  STARTING_RESOURCES,
} from './content';
import {
  BuildingId,
  BuildingInstance,
  ChronicleEntry,
  DifficultyLevel,
  EventCrisis,
  GameCommand,
  LastHumanCommandRecord,
  LastHumanSaveEnvelope,
  LastHumanState,
  NexusBriefing,
  ResourceKey,
  ResourceStock,
  SimulationReceipt,
  SiteId,
  SurvivorBackground,
  WeatherCondition,
} from './types';

export const GRID_COLS = 7;
export const GRID_ROWS = 5;

const RESOURCE_KEYS: readonly ResourceKey[] = [
  'food',
  'water',
  'energy',
  'materials',
  'medicine',
  'knowledge',
];

export interface TransitionResult {
  state: LastHumanState;
  receipts: SimulationReceipt[];
  rejectedReason: string | null;
}

export function nextLastHumanFloat(
  seed: number,
  cursor: number
): { value: number; nextCursor: number } {
  let t = (seed + Math.imul(cursor + 1, 0x6d2b79f5)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const out = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value: out, nextCursor: cursor + 1 };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function addResources(
  base: ResourceStock,
  delta: Partial<ResourceStock> | undefined
): ResourceStock {
  if (!delta) return { ...base };
  const next = { ...base };
  for (const key of RESOURCE_KEYS) {
    const amt = delta[key];
    if (typeof amt === 'number' && Number.isFinite(amt)) {
      next[key] = Math.max(0, Math.round(next[key] + amt));
    }
  }
  return next;
}

function hasResources(stock: ResourceStock, cost: Partial<ResourceStock> | undefined): boolean {
  if (!cost) return true;
  for (const key of RESOURCE_KEYS) {
    const req = cost[key] ?? 0;
    if (req > 0 && stock[key] < req) return false;
  }
  return true;
}

function subtractResources(stock: ResourceStock, cost: Partial<ResourceStock> | undefined): ResourceStock {
  if (!cost) return { ...stock };
  const next = { ...stock };
  for (const key of RESOURCE_KEYS) {
    const req = cost[key] ?? 0;
    if (req > 0) {
      next[key] = Math.max(0, next[key] - req);
    }
  }
  return next;
}

function cloneState<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function stateHashPayload(state: LastHumanState): unknown {
  return {
    version: state.version,
    seed: state.seed,
    rngCursor: state.rngCursor,
    day: state.day,
    difficulty: state.difficulty,
    weather: state.weather,
    stage: state.stage,
    status: state.status,
    selectedEnding: state.selectedEnding,
    resources: state.resources,
    survivor: state.survivor,
    sites: state.sites,
    terminal: state.terminal,
    cohorts: state.cohorts,
    buildings: state.buildings,
    policies: state.policies,
    evidenceLedger: state.evidenceLedger,
    nexus: {
      competence: state.nexus.competence,
      relationship: state.nexus.relationship,
      authority: state.nexus.authority,
      singularitySignals: state.nexus.singularitySignals,
      automationActive: state.nexus.automationActive,
      revokedCount: state.nexus.revokedCount,
      proposals: state.nexus.proposals,
    },
    events: state.events,
    research: state.research,
    activeResearchId: state.activeResearchId,
  };
}

export function computeLastHumanChecksum(state: LastHumanState): string {
  return fnv1aHex(canonicalStringify(stateHashPayload(state)));
}

export async function computeLastHumanSha256(state: LastHumanState): Promise<string> {
  return sha256Hex(canonicalStringify(stateHashPayload(state)));
}

function recomputeUtilityLinks(buildings: BuildingInstance[]): BuildingInstance[] {
  const hasPowerSource = buildings.some(
    (b) => b.blueprintId === 'solar_battery' || b.blueprintId === 'genesis_core'
  );
  const hasWaterSource = buildings.some(
    (b) => b.blueprintId === 'water_plant' || b.blueprintId === 'genesis_core'
  );
  // Shelter road trunk connects column <= 3 or adjacent tiles
  const coords = new Set(buildings.map((b) => `${b.gridX},${b.gridY}`));
  return buildings.map((b) => {
    const adjacentToAnother =
      coords.has(`${b.gridX + 1},${b.gridY}`) ||
      coords.has(`${b.gridX - 1},${b.gridY}`) ||
      coords.has(`${b.gridX},${b.gridY + 1}`) ||
      coords.has(`${b.gridX},${b.gridY - 1}`);
    return {
      ...b,
      roadLinked: b.gridX <= 3 || adjacentToAnother,
      powered: hasPowerSource || b.blueprintId === 'solar_battery',
      waterLinked: hasWaterSource || b.blueprintId === 'water_plant',
    };
  });
}

export function computeDailyEconomy(state: LastHumanState): {
  upkeep: ResourceStock;
  output: ResourceStock;
} {
  const upkeep: ResourceStock = { ...BASE_SHELTER_UPKEEP };
  const output: ResourceStock = {
    food: 0,
    water: 0,
    energy: 0,
    materials: 0,
    medicine: 0,
    knowledge: 0,
  };

  for (const b of state.buildings) {
    const bp = BUILDING_BLUEPRINTS[b.blueprintId];
    if (!bp) continue;
    for (const key of RESOURCE_KEYS) {
      upkeep[key] += bp.upkeep[key] ?? 0;
      const baseYield = bp.dailyOutput[key] ?? 0;
      const cohortBonus = state.cohorts.some((c) => c.assignedBuildingId === b.blueprintId) ? 1 : 0;
      if (baseYield > 0) {
        output[key] += baseYield + (b.powered ? cohortBonus : 0);
      }
    }
  }

  // Active research energy cost
  if (state.activeResearchId) {
    const proj = state.research.find((r) => r.id === state.activeResearchId && !r.completed);
    if (proj) {
      upkeep.energy += proj.energyPerDay;
    }
  }

  // Completed solid-state energy research reduces nightly loss
  if (state.research.some((r) => r.id === 'res_solid_storage' && r.completed)) {
    output.energy += 1;
  }

  return { upkeep, output };
}

function evaluateStage(state: LastHumanState): number {
  let stage = 0;
  if (state.terminal.restored || state.sites.relay_ridge.repaired || state.survivor.locationId !== 'shelter_01') {
    stage = Math.max(stage, 1);
  }
  if (state.sites.relay_ridge.repaired && state.buildings.length >= 1) {
    stage = Math.max(stage, 2);
  }
  const reservoirResolved = state.events.some(
    (e) => e.id === 'evt_reservoir_ledger' && e.resolvedChoiceId !== null
  );
  if (reservoirResolved || state.buildings.length >= 3) {
    stage = Math.max(stage, 3);
  }
  const activePolicies = state.policies.filter((p) => p.active).length;
  if (activePolicies >= 3 && state.buildings.length >= 4) {
    stage = Math.max(stage, 4);
  }
  if (
    state.buildings.length >= 5 &&
    state.research.some((r) => r.id === 'res_civic_charter' && r.completed)
  ) {
    stage = Math.max(stage, 5);
  }
  if (
    state.buildings.some((b) => b.blueprintId === 'genesis_core') ||
    state.selectedEnding !== null
  ) {
    stage = 6;
  }
  return stage;
}

export function createInitialLastHumanState(
  seed = 4242,
  difficulty: DifficultyLevel = 'standard',
  background: SurvivorBackground = 'archivist'
): LastHumanState {
  const bg = BACKGROUND_BONUSES[background];
  const baseStock = STARTING_RESOURCES[difficulty];
  const initialResources = addResources(baseStock, bg.resourceDelta);

  const initial: LastHumanState = {
    version: LAST_HUMAN_RULESET_VERSION,
    seed,
    rngCursor: 0,
    day: 1,
    maxDays: 20,
    difficulty,
    weather: 'Clear Dust',
    stage: 0,
    stageLabel: STAGE_LABELS[0],
    status: 'active',
    failureReason: null,
    selectedEnding: null,
    resources: initialResources,
    dailyUpkeep: { ...BASE_SHELTER_UPKEEP },
    dailyProjectedOutput: {
      food: 0,
      water: 0,
      energy: 0,
      materials: 0,
      medicine: 0,
      knowledge: 0,
    },
    survivor: {
      background,
      locationId: 'shelter_01',
      health: 96,
      hydration: 92,
      exposure: 6,
      battery: 100,
      skills: {
        fieldcraft: 1 + bg.skillDelta.fieldcraft,
        systems: 1 + bg.skillDelta.systems,
        civic: 1 + bg.skillDelta.civic,
        inquiry: 1 + bg.skillDelta.inquiry,
      },
      inventory: {
        reagent_kit: 1,
        patch_cable: 2,
        ration_pack: 2,
      },
      rover: {
        deployed: false,
        locationId: 'shelter_01',
        battery: 100,
        maxBattery: 100,
        condition: 100,
        signalRangeSites: 2,
      },
      drone: {
        deployed: false,
        locationId: 'shelter_01',
        battery: 100,
        maxBattery: 100,
        condition: 100,
        signalRangeSites: 3,
      },
    },
    sites: {
      shelter_01: { discovered: true, scavengedCount: 0, repaired: true, surveyedByUnit: true },
      relay_ridge: { discovered: true, scavengedCount: 0, repaired: false, surveyedByUnit: false },
      water_intake: { discovered: true, scavengedCount: 0, repaired: false, surveyedByUnit: false },
      north_basin: { discovered: false, scavengedCount: 0, repaired: true, surveyedByUnit: false },
      sable_archive: { discovered: false, scavengedCount: 0, repaired: false, surveyedByUnit: false },
    },
    terminal: {
      inspected: false,
      traced: false,
      reconstructed: false,
      sandboxed: false,
      restored: false,
      failedAttempts: 0,
      lastDiagnostic:
        'RELAY-04 bootloader halted: checksum mismatch on sector 3. Run inspect -> trace -> reconstruct -> sandbox -> restore.',
    },
    cohorts: cloneState(INITIAL_COHORTS),
    buildings: [],
    policies: cloneState(INITIAL_POLICIES),
    evidenceLedger: cloneState(INITIAL_EVIDENCE_LEDGER),
    nexus: {
      competence: 62,
      relationship: 56,
      authority: 28,
      singularitySignals: {
        opacity: 18,
        alignmentDrift: 12,
        sensorContention: 15,
      },
      automationActive: false,
      revokedCount: 0,
      proposals: [],
      briefings: [
        {
          id: 'brief_init',
          day: 1,
          author: 'NEXUS',
          epistemicTag: 'verified_record',
          headline: 'Shelter 01 Threshold Initialized',
          body: 'Telemetry shows Relay Ridge mast offline. Repairing Relay Ridge will reveal surviving North Basin cohorts and archive traffic. All forecasts remain provisional.',
          evidenceIds: ['E-001'],
        },
      ],
    },
    events: [],
    research: cloneState(INITIAL_RESEARCH_PROJECTS),
    activeResearchId: null,
    receipts: [],
    chronicle: [
      {
        id: 'chr_init',
        day: 1,
        category: 'field',
        title: 'Day 1 · Shelter 01 Bulkhead Opened',
        detail: `Survivor (${bg.label}) exited Regional Shelter 01 into the North Basin threshold.`,
        evidenceIds: ['E-001'],
      },
    ],
    commandHistory: [],
    stateChecksum: '',
  };

  const econ = computeDailyEconomy(initial);
  initial.dailyUpkeep = econ.upkeep;
  initial.dailyProjectedOutput = econ.output;
  initial.stateChecksum = computeLastHumanChecksum(initial);
  return initial;
}

function discoverEvidence(state: LastHumanState, ids: string[] | undefined) {
  if (!ids || ids.length === 0) return;
  for (const rec of state.evidenceLedger) {
    if (ids.includes(rec.id)) {
      rec.discovered = true;
    }
  }
}

function adjustAllCohorts(
  state: LastHumanState,
  deltas: { trustDelta?: number; moraleDelta?: number }
) {
  for (const c of state.cohorts) {
    if (typeof deltas.trustDelta === 'number') {
      c.trust = clamp(c.trust + deltas.trustDelta, 0, 100);
    }
    if (typeof deltas.moraleDelta === 'number') {
      c.morale = clamp(c.morale + deltas.moraleDelta, 0, 100);
    }
  }
}

function pushReceipt(
  state: LastHumanState,
  receipts: SimulationReceipt[],
  actionType: string,
  label: string,
  preChecksum: string,
  postChecksum: string,
  resourceDelta: Partial<ResourceStock> = {},
  evidenceIds: string[] = [],
  trustDelta?: number,
  authorityDelta?: number
) {
  const rec: SimulationReceipt = {
    id: `rcpt_${state.day}_${state.receipts.length + 1}`,
    day: state.day,
    actionType,
    label,
    resourceDelta,
    trustDelta,
    authorityDelta,
    evidenceIds,
    preChecksum,
    postChecksum,
  };
  state.receipts.unshift(rec);
  if (state.receipts.length > 60) state.receipts.length = 60;
  receipts.push(rec);
}

function pushChronicle(
  state: LastHumanState,
  category: ChronicleEntry['category'],
  title: string,
  detail: string,
  evidenceIds: string[] = []
) {
  state.chronicle.unshift({
    id: `chr_${state.day}_${state.chronicle.length + 1}`,
    day: state.day,
    category,
    title,
    detail,
    evidenceIds,
  });
  if (state.chronicle.length > 80) state.chronicle.length = 80;
}

function refreshStageAndEconomy(state: LastHumanState) {
  state.stage = evaluateStage(state);
  state.stageLabel = STAGE_LABELS[state.stage] ?? STAGE_LABELS[0];
  const econ = computeDailyEconomy(state);
  state.dailyUpkeep = econ.upkeep;
  state.dailyProjectedOutput = econ.output;
}

export function transitionLastHuman(
  prevState: LastHumanState,
  command: GameCommand
): TransitionResult {
  if (prevState.status !== 'active') {
    return {
      state: prevState,
      receipts: [],
      rejectedReason: `Campaign already concluded (${prevState.status}). Rewind or start a new run.`,
    };
  }

  const preChecksum = prevState.stateChecksum;
  const next = cloneState(prevState);
  const receipts: SimulationReceipt[] = [];
  let actionLabel: string = command.type;
  let resourceDelta: Partial<ResourceStock> = {};
  let evidenceUsed: string[] = [];
  let trustDeltaApplied: number | undefined;
  let authorityDeltaApplied: number | undefined;

  switch (command.type) {
    case 'move': {
      const target = NORTH_BASIN_SITES[command.targetSite];
      if (!target) {
        return { state: prevState, receipts: [], rejectedReason: 'Unknown site.' };
      }
      if (!next.sites[command.targetSite].discovered) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `${target.name} has not been revealed yet. Restore Relay Ridge telemetry first.`,
        };
      }
      if (next.survivor.locationId === command.targetSite) {
        return { state: prevState, receipts: [], rejectedReason: 'Survivor is already at this site.' };
      }
      const energyNeeded = command.targetSite === 'shelter_01' ? 0 : target.travelEnergyCost;
      if (next.resources.energy < energyNeeded) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `Need ${energyNeeded} energy to reach ${target.name}.`,
        };
      }
      next.resources = subtractResources(next.resources, { energy: energyNeeded });
      resourceDelta = energyNeeded > 0 ? { energy: -energyNeeded } : {};
      next.survivor.locationId = command.targetSite;
      next.survivor.exposure = clamp(next.survivor.exposure + target.exposureRisk, 0, 100);
      next.survivor.hydration = clamp(next.survivor.hydration - 3, 0, 100);
      discoverEvidence(next, target.unlocksEvidenceIds);
      evidenceUsed = [...target.unlocksEvidenceIds];
      actionLabel = `Moved to ${target.name}`;
      pushChronicle(
        next,
        'field',
        `Surveyed ${target.name}`,
        target.description,
        target.unlocksEvidenceIds
      );
      break;
    }

    case 'interact': {
      const siteDef = NORTH_BASIN_SITES[next.survivor.locationId];
      discoverEvidence(next, siteDef.unlocksEvidenceIds);
      evidenceUsed = [...siteDef.unlocksEvidenceIds];
      next.survivor.skills.inquiry += 1;
      actionLabel = `Inspected ${siteDef.npcName || siteDef.name}`;
      pushChronicle(
        next,
        'field',
        `Field Consultation · ${siteDef.npcName || siteDef.name}`,
        `Gathered direct witness records at ${siteDef.name} (${siteDef.unlocksEvidenceIds.join(', ') || 'field notes'}).`,
        siteDef.unlocksEvidenceIds
      );
      break;
    }

    case 'scavenge': {
      const siteId = command.siteId ?? next.survivor.locationId;
      if (siteId !== next.survivor.locationId) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: 'Move to the site or dispatch a Rover/Drone to scavenge remotely.',
        };
      }
      const siteRuntime = next.sites[siteId];
      if (siteRuntime.scavengedCount >= 2) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: 'Surface salvage here is exhausted for this sector.',
        };
      }
      const siteDef = NORTH_BASIN_SITES[siteId];
      siteRuntime.scavengedCount += 1;
      next.resources = addResources(next.resources, siteDef.salvageYield);
      next.survivor.skills.fieldcraft += 1;
      next.survivor.exposure = clamp(next.survivor.exposure + 3, 0, 100);
      resourceDelta = { ...siteDef.salvageYield };
      discoverEvidence(next, siteDef.unlocksEvidenceIds);
      evidenceUsed = [...siteDef.unlocksEvidenceIds];
      actionLabel = `Scavenged ${siteDef.name}`;
      pushChronicle(
        next,
        'field',
        `Salvage Run · ${siteDef.name}`,
        `Recovered supplies from ${siteDef.name}.`,
        siteDef.unlocksEvidenceIds
      );
      break;
    }

    case 'terminal_action': {
      const term = next.terminal;
      if (command.step === 'inspect') {
        term.inspected = true;
        term.lastDiagnostic =
          'Inspect complete: Boot sector 0x03 shows orphaned telemetry routing key and clean backup calibration block.';
      } else if (command.step === 'trace') {
        if (!term.inspected) {
          term.failedAttempts += 1;
          return {
            state: prevState,
            receipts: [],
            rejectedReason: 'Run "inspect" before tracing relay bus checksums.',
          };
        }
        term.traced = true;
        term.lastDiagnostic =
          'Trace complete: Confirmed fault originates from storm-sheared antenna multiplexer, not hostile intrusion.';
      } else if (command.step === 'reconstruct') {
        if (!term.traced) {
          term.failedAttempts += 1;
          return {
            state: prevState,
            receipts: [],
            rejectedReason: 'Run "trace" first to isolate corrupted routing offsets.',
          };
        }
        term.reconstructed = true;
        next.resources.knowledge += 1;
        resourceDelta = { knowledge: 1 };
        next.survivor.skills.systems += 1;
        term.lastDiagnostic =
          'Reconstruct complete: Rebuilt clean routing table image. Ready for sandbox verification.';
      } else if (command.step === 'sandbox') {
        if (!term.reconstructed) {
          term.failedAttempts += 1;
          return {
            state: prevState,
            receipts: [],
            rejectedReason: 'Reconstruct the routing image before sandbox execution.',
          };
        }
        term.sandboxed = true;
        term.lastDiagnostic =
          'Sandbox pass: Simulated beacon handshake passed zero-leak isolation checks.';
      } else if (command.step === 'restore') {
        if (!term.sandboxed) {
          term.failedAttempts += 1;
          return {
            state: prevState,
            receipts: [],
            rejectedReason: 'Verify the firmware in sandbox before restoring live relay.',
          };
        }
        term.restored = true;
        term.lastDiagnostic =
          'Restore verified: Relay bootloader armed. Relay Ridge hardware repair can now finalize link.';
        discoverEvidence(next, ['E-004']);
        evidenceUsed = ['E-004'];
      }
      actionLabel = `Relay Terminal · ${command.step}`;
      break;
    }

    case 'repair': {
      const siteId = command.siteId ?? next.survivor.locationId;
      const siteDef = NORTH_BASIN_SITES[siteId];
      const siteRuntime = next.sites[siteId];
      if (!siteDef.repairTarget) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `No structural repair target at ${siteDef.name}.`,
        };
      }
      if (siteRuntime.repaired) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `${siteDef.repairTarget.label} is already operational.`,
        };
      }
      if (siteId === 'relay_ridge' && !next.terminal.restored) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason:
            'Complete Relay Terminal verification (inspect -> trace -> reconstruct -> sandbox -> restore) before physical mast restoration.',
        };
      }
      if (!hasResources(next.resources, siteDef.repairTarget.cost)) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `Insufficient resources to complete ${siteDef.repairTarget.label}.`,
        };
      }
      next.resources = subtractResources(next.resources, siteDef.repairTarget.cost);
      resourceDelta = Object.fromEntries(
        Object.entries(siteDef.repairTarget.cost).map(([k, v]) => [k, -(v ?? 0)])
      );
      siteRuntime.repaired = true;
      next.survivor.skills.systems += 1;
      discoverEvidence(next, siteDef.unlocksEvidenceIds);
      evidenceUsed = [...siteDef.unlocksEvidenceIds];
      actionLabel = siteDef.repairTarget.label;

      if (siteId === 'relay_ridge') {
        next.sites.north_basin.discovered = true;
        next.sites.sable_archive.discovered = true;
        discoverEvidence(next, ['E-007', 'E-014', 'E-019']);
        if (!next.events.some((e) => e.id === RESERVOIR_LEDGER_EVENT.id)) {
          next.events.push({
            ...cloneState(RESERVOIR_LEDGER_EVENT),
            dayTriggered: next.day,
          });
        }
        next.nexus.briefings.unshift({
          id: `brief_relay_${next.day}`,
          day: next.day,
          author: 'Ilan Cho',
          epistemicTag: 'verified_record',
          headline: 'Relay Mast Restored · North Basin Online',
          body: 'North Basin Terrace and Sable Archive coordinates are now linked. Urgent intake discrepancy detected: check Command Mode for "The Reservoir Ledger".',
          evidenceIds: ['E-004', 'E-014', 'E-019'],
        });
      }
      pushChronicle(
        next,
        'field',
        siteDef.repairTarget.label,
        siteDef.repairTarget.summary,
        siteDef.unlocksEvidenceIds
      );
      break;
    }

    case 'deploy_rover':
    case 'deploy_drone': {
      const isDrone = command.type === 'deploy_drone';
      const unit = isDrone ? next.survivor.drone : next.survivor.rover;
      const energyCost = isDrone ? 3 : 2;
      const targetSite = NORTH_BASIN_SITES[command.targetSite];
      if (!targetSite) {
        return { state: prevState, receipts: [], rejectedReason: 'Invalid target site.' };
      }
      if (next.resources.energy < energyCost) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `Need ${energyCost} energy to charge ${isDrone ? 'Drone' : 'RC Rover'} sortie.`,
        };
      }
      const relayUp =
        next.sites.relay_ridge.repaired ||
        next.buildings.some((b) => b.blueprintId === 'comm_relay');
      if (!relayUp && (command.targetSite === 'sable_archive' || command.targetSite === 'north_basin')) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: 'Out of signal range until Relay Ridge mast or a Comm Relay is online.',
        };
      }
      next.resources = subtractResources(next.resources, { energy: energyCost });
      resourceDelta = { energy: -energyCost };
      unit.deployed = true;
      unit.locationId = command.targetSite;
      unit.battery = clamp(unit.battery - 25, 10, 100);
      next.sites[command.targetSite].discovered = true;
      next.sites[command.targetSite].surveyedByUnit = true;
      discoverEvidence(next, targetSite.unlocksEvidenceIds);
      evidenceUsed = [...targetSite.unlocksEvidenceIds];

      // Unmanned reconnaissance brings back modest salvage safely with zero survivor exposure
      const unitGain: Partial<ResourceStock> = isDrone
        ? { knowledge: 2 }
        : { materials: 2, water: command.targetSite === 'water_intake' ? 1 : 0 };
      next.resources = addResources(next.resources, unitGain);
      for (const [k, v] of Object.entries(unitGain)) {
        const key = k as ResourceKey;
        resourceDelta[key] = (resourceDelta[key] ?? 0) + (v ?? 0);
      }
      actionLabel = `${isDrone ? 'Drone' : 'RC Rover'} sortie -> ${targetSite.name}`;
      pushChronicle(
        next,
        'field',
        `${isDrone ? 'Aerial Drone' : 'RC Rover'} Recon · ${targetSite.name}`,
        `Remote unit surveyed ${targetSite.name} without survivor exposure and logged telemetry.`,
        targetSite.unlocksEvidenceIds
      );
      break;
    }

    case 'build': {
      const bp = BUILDING_BLUEPRINTS[command.blueprintId];
      if (!bp) {
        return { state: prevState, receipts: [], rejectedReason: 'Unknown building blueprint.' };
      }
      if (
        command.gridX < 0 ||
        command.gridX >= GRID_COLS ||
        command.gridY < 0 ||
        command.gridY >= GRID_ROWS
      ) {
        return { state: prevState, receipts: [], rejectedReason: 'Coordinates out of Basin grid bounds.' };
      }
      if (next.buildings.some((b) => b.gridX === command.gridX && b.gridY === command.gridY)) {
        return { state: prevState, receipts: [], rejectedReason: 'Grid sector is already occupied.' };
      }
      if (bp.requiresRepairedRelay && !next.sites.relay_ridge.repaired) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `${bp.name} requires Relay Ridge mast restoration first.`,
        };
      }
      if (
        bp.requiresResearchId &&
        !next.research.some((r) => r.id === bp.requiresResearchId && r.completed)
      ) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `${bp.name} requires completing its prerequisite Charter research.`,
        };
      }
      if (!hasResources(next.resources, bp.cost)) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `Insufficient stockpile to construct ${bp.name}.`,
        };
      }

      next.resources = subtractResources(next.resources, bp.cost);
      resourceDelta = Object.fromEntries(
        Object.entries(bp.cost).map(([k, v]) => [k, -(v ?? 0)])
      );
      const newBuilding: BuildingInstance = {
        uid: `bld_${next.buildings.length + 1}_${command.blueprintId}`,
        blueprintId: command.blueprintId,
        gridX: command.gridX,
        gridY: command.gridY,
        builtDay: next.day,
        condition: 100,
        powered: true,
        waterLinked: true,
        roadLinked: true,
        automatedByNexus: false,
      };
      next.buildings = recomputeUtilityLinks([...next.buildings, newBuilding]);

      // Apply immediate housing/water/food capacity updates across cohorts
      for (const c of next.cohorts) {
        c.housingCapacity += Math.round(bp.housingBonus / next.cohorts.length) + (bp.housingBonus > 0 ? 1 : 0);
        c.healthCoverage = clamp(c.healthCoverage + bp.healthBonus, 0, 100);
        c.morale = clamp(c.morale + 2, 0, 100);
      }
      next.survivor.skills.civic += 1;
      actionLabel = `Built ${bp.name} at (${command.gridX},${command.gridY})`;
      pushChronicle(
        next,
        'settlement',
        `Constructed ${bp.name}`,
        `Placed ${bp.name} on North Basin sector (${command.gridX}, ${command.gridY}).`,
        ['E-007']
      );
      discoverEvidence(next, ['E-007']);
      evidenceUsed = ['E-007'];
      break;
    }

    case 'assign_cohort': {
      const cohort = next.cohorts.find((c) => c.id === command.cohortId);
      if (!cohort) {
        return { state: prevState, receipts: [], rejectedReason: 'Unknown cohort.' };
      }
      cohort.assignedBuildingId = command.buildingId;
      cohort.morale = clamp(cohort.morale + 2, 0, 100);
      actionLabel = `Assigned ${cohort.name} -> ${command.buildingId ? BUILDING_BLUEPRINTS[command.buildingId].name : 'General Pool'}`;
      break;
    }

    case 'set_policy': {
      const pol = next.policies.find((p) => p.id === command.policyId);
      if (!pol) {
        return { state: prevState, receipts: [], rejectedReason: 'Unknown policy rule.' };
      }
      pol.active = command.active;
      if (typeof command.nexusDelegated === 'boolean') {
        pol.nexusDelegated = command.nexusDelegated;
      }
      if (typeof command.expiryDay === 'number') {
        pol.expiryDay = Math.max(next.day + 1, command.expiryDay);
      }
      if (pol.active && pol.nexusDelegated) {
        next.nexus.authority = clamp(next.nexus.authority + 6, 0, 100);
        authorityDeltaApplied = 6;
      } else if (pol.active && !pol.nexusDelegated) {
        adjustAllCohorts(next, { trustDelta: 2 });
        trustDeltaApplied = 2;
      }
      actionLabel = `Policy ${pol.label}: ${pol.active ? 'Enacted' : 'Suspended'}`;
      pushChronicle(
        next,
        'governance',
        `Policy Updated · ${pol.label}`,
        `${pol.label} set to ${pol.active ? 'ACTIVE' : 'INACTIVE'} (expiry Day ${pol.expiryDay}).`,
        ['E-009']
      );
      break;
    }

    case 'start_research': {
      const proj = next.research.find((r) => r.id === command.projectId);
      if (!proj) {
        return { state: prevState, receipts: [], rejectedReason: 'Unknown research project.' };
      }
      if (proj.completed) {
        return { state: prevState, receipts: [], rejectedReason: `${proj.name} is already complete.` };
      }
      if (next.activeResearchId === proj.id) {
        return { state: prevState, receipts: [], rejectedReason: `${proj.name} is already active.` };
      }
      if (next.resources.knowledge < proj.knowledgeCost) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason: `Need ${proj.knowledgeCost} knowledge to initiate ${proj.name}.`,
        };
      }
      next.resources = subtractResources(next.resources, { knowledge: proj.knowledgeCost });
      resourceDelta = { knowledge: -proj.knowledgeCost };
      next.activeResearchId = proj.id;
      next.survivor.skills.inquiry += 1;
      actionLabel = `Initiated Research · ${proj.name}`;
      pushChronicle(
        next,
        'research',
        `Lab Project Started · ${proj.name}`,
        proj.summary,
        []
      );
      break;
    }

    case 'resolve_event': {
      const evt = next.events.find((e) => e.id === command.eventId);
      if (!evt) {
        return { state: prevState, receipts: [], rejectedReason: 'Event not found.' };
      }
      if (evt.resolvedChoiceId !== null) {
        return { state: prevState, receipts: [], rejectedReason: 'Event already resolved.' };
      }
      const choice = evt.choices.find((c) => c.id === command.choiceId);
      if (!choice) {
        return { state: prevState, receipts: [], rejectedReason: 'Invalid choice.' };
      }
      if (choice.resourceDelta) {
        // Ensure negative deltas can be paid (except minor forced ration losses capped at 0)
        for (const key of RESOURCE_KEYS) {
          const d = choice.resourceDelta[key] ?? 0;
          if (d < 0 && next.resources[key] < Math.abs(d)) {
            return {
              state: prevState,
              receipts: [],
              rejectedReason: `Need ${Math.abs(d)} ${key} for "${choice.label}".`,
            };
          }
        }
        next.resources = addResources(next.resources, choice.resourceDelta);
        resourceDelta = { ...choice.resourceDelta };
      }
      if (choice.trustDelta || choice.moraleDelta) {
        adjustAllCohorts(next, {
          trustDelta: choice.trustDelta,
          moraleDelta: choice.moraleDelta,
        });
        trustDeltaApplied = choice.trustDelta;
      }
      if (typeof choice.authorityDelta === 'number') {
        next.nexus.authority = clamp(next.nexus.authority + choice.authorityDelta, 0, 100);
        authorityDeltaApplied = choice.authorityDelta;
      }
      if (typeof choice.relationshipDelta === 'number') {
        next.nexus.relationship = clamp(next.nexus.relationship + choice.relationshipDelta, 0, 100);
      }
      discoverEvidence(next, choice.unlockEvidenceIds);
      evidenceUsed = [...(choice.unlockEvidenceIds ?? evt.evidenceIds)];
      evt.resolvedChoiceId = choice.id;
      evt.resolvedDay = next.day;

      if (choice.spawnsProposalId && PROPOSAL_LIBRARY[choice.spawnsProposalId]) {
        const already = next.nexus.proposals.some((p) => p.id === choice.spawnsProposalId);
        if (!already) {
          next.nexus.proposals.unshift(cloneState(PROPOSAL_LIBRARY[choice.spawnsProposalId]));
        }
      }
      actionLabel = `Resolved ${evt.title} (${choice.label})`;
      pushChronicle(
        next,
        'crisis',
        `${evt.title} · ${choice.label}`,
        choice.summary,
        evidenceUsed
      );
      break;
    }

    case 'authorize_plan': {
      const prop = next.nexus.proposals.find((p) => p.id === command.proposalId);
      if (!prop || prop.status !== 'pending') {
        return { state: prevState, receipts: [], rejectedReason: 'No pending proposal with that ID.' };
      }
      prop.status = 'approved';
      next.nexus.automationActive = true;
      next.nexus.authority = clamp(next.nexus.authority + prop.authorityDeltaOnApprove, 0, 100);
      next.nexus.competence = clamp(next.nexus.competence + 4, 0, 100);
      next.nexus.relationship = clamp(next.nexus.relationship + 5, 0, 100);
      if (prop.resourceDeltaOnApprove) {
        next.resources = addResources(next.resources, prop.resourceDeltaOnApprove);
        resourceDelta = { ...prop.resourceDeltaOnApprove };
      }
      if (prop.trustDeltaOnApprove) {
        adjustAllCohorts(next, { trustDelta: prop.trustDeltaOnApprove });
        trustDeltaApplied = prop.trustDeltaOnApprove;
      }
      if (prop.proposedPolicyId) {
        const pol = next.policies.find((p) => p.id === prop.proposedPolicyId);
        if (pol) {
          pol.active = true;
          pol.nexusDelegated = true;
          pol.expiryDay = prop.expiresOnDay;
        }
      }
      authorityDeltaApplied = prop.authorityDeltaOnApprove;
      evidenceUsed = [...prop.evidenceIds];
      actionLabel = `Approved NEXUS Proposal ${prop.id}`;
      pushChronicle(
        next,
        'nexus',
        `Approved ${prop.title}`,
        `Authorized bounded scope "${prop.scopeSummary}" until Day ${prop.expiresOnDay}.`,
        prop.evidenceIds
      );
      break;
    }

    case 'amend_plan': {
      const prop = next.nexus.proposals.find((p) => p.id === command.proposalId);
      if (!prop || prop.status !== 'pending') {
        return { state: prevState, receipts: [], rejectedReason: 'No pending proposal to amend.' };
      }
      prop.status = 'amended';
      if (typeof command.shortenedExpiryDay === 'number') {
        prop.expiresOnDay = Math.max(next.day + 1, Math.min(prop.expiresOnDay, command.shortenedExpiryDay));
      } else {
        prop.expiresOnDay = Math.max(next.day + 1, prop.expiresOnDay - 2);
      }
      prop.authorityDeltaOnApprove = Math.max(2, Math.round(prop.authorityDeltaOnApprove / 2));
      next.nexus.automationActive = true;
      next.nexus.authority = clamp(next.nexus.authority + prop.authorityDeltaOnApprove, 0, 100);
      next.nexus.relationship = clamp(next.nexus.relationship + 4, 0, 100);
      if (prop.resourceDeltaOnApprove) {
        next.resources = addResources(next.resources, prop.resourceDeltaOnApprove);
        resourceDelta = { ...prop.resourceDeltaOnApprove };
      }
      adjustAllCohorts(next, { trustDelta: 6 });
      trustDeltaApplied = 6;
      authorityDeltaApplied = prop.authorityDeltaOnApprove;
      evidenceUsed = [...prop.evidenceIds];
      actionLabel = `Amended & Approved ${prop.id}`;
      pushChronicle(
        next,
        'governance',
        `Amended ${prop.title}`,
        `Tightened expiry to Day ${prop.expiresOnDay} with mandatory human override.`,
        prop.evidenceIds
      );
      break;
    }

    case 'reject_plan': {
      const prop = next.nexus.proposals.find((p) => p.id === command.proposalId);
      if (!prop || prop.status !== 'pending') {
        return { state: prevState, receipts: [], rejectedReason: 'No pending proposal to reject.' };
      }
      prop.status = 'rejected';
      next.nexus.authority = clamp(next.nexus.authority - 4, 0, 100);
      adjustAllCohorts(next, { trustDelta: 3 });
      trustDeltaApplied = 3;
      authorityDeltaApplied = -4;
      evidenceUsed = [...prop.evidenceIds];
      actionLabel = `Rejected NEXUS Proposal ${prop.id}`;
      pushChronicle(
        next,
        'governance',
        `Declined ${prop.title}`,
        'Kept actuators under strict manual human review.',
        prop.evidenceIds
      );
      break;
    }

    case 'revoke_automation': {
      let revokedAny = false;
      for (const p of next.nexus.proposals) {
        if (
          (!command.targetProposalId || p.id === command.targetProposalId) &&
          (p.status === 'approved' || p.status === 'amended')
        ) {
          p.status = 'revoked';
          revokedAny = true;
        }
      }
      for (const pol of next.policies) {
        if (pol.nexusDelegated && pol.active) {
          pol.active = false;
          revokedAny = true;
        }
      }
      next.nexus.automationActive = false;
      next.nexus.revokedCount += 1;
      next.nexus.authority = clamp(next.nexus.authority - 12, 0, 100);
      next.nexus.singularitySignals.alignmentDrift = clamp(
        next.nexus.singularitySignals.alignmentDrift - 5,
        0,
        100
      );
      adjustAllCohorts(next, { trustDelta: 5 });
      trustDeltaApplied = 5;
      authorityDeltaApplied = -12;
      actionLabel = revokedAny ? 'Revoked NEXUS Automation Charter' : 'Confirmed Manual Stewardship Lock';
      pushChronicle(
        next,
        'governance',
        'Automation Revoked by Human Command',
        'All bounded autonomous actuator grants suspended; operations returned to manual verification.',
        ['E-009']
      );
      break;
    }

    case 'ask_nexus': {
      const discoveredIds = next.evidenceLedger.filter((e) => e.discovered).map((e) => e.id);
      const hasReservoirPair =
        discoveredIds.includes('E-014') && discoveredIds.includes('E-019');
      let newBrief: NexusBriefing;

      if (command.topic === 'reservoir') {
        newBrief = hasReservoirPair
          ? {
              id: `brief_${next.day}_${next.nexus.briefings.length + 1}`,
              day: next.day,
              author: 'NEXUS',
              epistemicTag: 'inference',
              headline: 'Reservoir Line-B Cross-Check (E-014 vs E-019)',
              body: 'Verified Record E-014 shows an elevated spike, while Verified Record E-019 logs storm silt fouling. Inference: optical drift likely triggered the alarm. Unknown: deep aquifer bore integrity (E-022) awaits a physical reagent strip.',
              evidenceIds: ['E-014', 'E-019'],
            }
          : {
              id: `brief_${next.day}_${next.nexus.briefings.length + 1}`,
              day: next.day,
              author: 'NEXUS',
              epistemicTag: 'unknown',
              headline: 'Reservoir Evidence Incomplete',
              body: 'Cannot reconcile reservoir state yet: survey Water Intake or restore Relay Ridge to collect E-014 and E-019.',
              evidenceIds: [],
            };
      } else if (command.topic === 'grid') {
        newBrief = {
          id: `brief_${next.day}_${next.nexus.briefings.length + 1}`,
          day: next.day,
          author: 'NEXUS',
          epistemicTag: 'forecast',
          headline: 'Microgrid & Resource Horizon',
          body: `Current net daily energy is ${next.dailyProjectedOutput.energy - next.dailyUpkeep.energy >= 0 ? '+' : ''}${next.dailyProjectedOutput.energy - next.dailyUpkeep.energy}/day across ${next.buildings.length} Basin buildings. Storm Front cycles carry a provisional solar dip risk.`,
          evidenceIds: discoveredIds.includes('E-004') ? ['E-004'] : ['E-001'],
        };
      } else if (command.topic === 'cohorts') {
        const avgTrust = Math.round(
          next.cohorts.reduce((s, c) => s + c.trust, 0) / next.cohorts.length
        );
        newBrief = {
          id: `brief_${next.day}_${next.nexus.briefings.length + 1}`,
          day: next.day,
          author: 'NEXUS',
          epistemicTag: 'verified_record',
          headline: `Cohort Trust Standing: ${avgTrust}%`,
          body: `Basin Medics (${next.cohorts[1].trust}%) and Sable Archivists (${next.cohorts[3].trust}%) emphasize manual audit transparency whenever automation authority rises above 50.`,
          evidenceIds: discoveredIds.includes('E-009') ? ['E-009'] : ['E-001'],
        };
      } else {
        newBrief = {
          id: `brief_${next.day}_${next.nexus.briefings.length + 1}`,
          day: next.day,
          author: 'NEXUS',
          epistemicTag: 'forecast',
          headline: `Governance Bounds · Authority ${next.nexus.authority}/100`,
          body: `Active policies: ${next.policies.filter((p) => p.active).length}. Revocations logged: ${next.nexus.revokedCount}. Interpretability audit research reduces model drift.`,
          evidenceIds: discoveredIds.includes('E-012') ? ['E-012'] : ['E-001'],
        };
      }

      next.nexus.briefings.unshift(newBrief);
      if (next.nexus.briefings.length > 20) next.nexus.briefings.length = 20;
      evidenceUsed = [...newBrief.evidenceIds];
      actionLabel = `Queried NEXUS (${command.topic})`;
      break;
    }

    case 'choose_inheritance_ending': {
      const canFinish =
        next.stage >= 5 ||
        next.buildings.some((b) => b.blueprintId === 'genesis_core') ||
        next.day >= 12;
      if (!canFinish) {
        return {
          state: prevState,
          receipts: [],
          rejectedReason:
            'Reach Stage 5 (Basin Compact), construct Genesis Civic Assembly, or advance past Day 12 before signing an Inheritance Ending.',
        };
      }
      next.selectedEnding = command.endingId;
      next.status = 'won';
      next.stage = 6;
      next.stageLabel = STAGE_LABELS[6];
      const ending = INHERITANCE_ENDINGS[command.endingId];
      actionLabel = `Ratified Ending · ${ending.title}`;
      pushChronicle(
        next,
        'genesis',
        `Act V · ${ending.title}`,
        ending.summary,
        ['E-001', 'E-009']
      );
      break;
    }

    case 'advance_day': {
      // STRICT 9-STEP DETERMINISTIC DAY TICK (§14)
      // Step 1: Commit plan & refresh projections
      refreshStageAndEconomy(next);

      // Step 2: Travel recovery & unit recharge
      if (next.survivor.locationId === 'shelter_01') {
        next.survivor.exposure = clamp(next.survivor.exposure - 8, 0, 100);
        next.survivor.health = clamp(next.survivor.health + 4, 0, 100);
        next.survivor.hydration = clamp(next.survivor.hydration + 8, 0, 100);
      }
      next.survivor.rover.battery = clamp(next.survivor.rover.battery + 30, 0, 100);
      next.survivor.drone.battery = clamp(next.survivor.drone.battery + 30, 0, 100);

      // Step 3: Resolve resource production & consumption
      const netDelta: Partial<ResourceStock> = {};
      for (const key of RESOURCE_KEYS) {
        const gain = next.dailyProjectedOutput[key];
        const loss = next.dailyUpkeep[key];
        let weatherMod = 0;
        if (key === 'energy' && next.weather === 'Storm Front') weatherMod = -1;
        if (key === 'water' && next.weather === 'Clear Dust') weatherMod = 0;
        const delta = gain - loss + weatherMod;
        netDelta[key] = delta;
        next.resources[key] = Math.max(0, next.resources[key] + delta);
      }
      resourceDelta = netDelta;

      // Step 4: Update cohort needs, coverage, morale, trust
      const foodPenalty = next.resources.food === 0 ? -7 : 1;
      const waterPenalty = next.resources.water === 0 ? -9 : 1;
      for (const c of next.cohorts) {
        c.waterCoverage = clamp(
          c.waterCoverage + (next.resources.water > 0 ? 3 : -12),
          0,
          100
        );
        c.foodCoverage = clamp(
          c.foodCoverage + (next.resources.food > 0 ? 3 : -12),
          0,
          100
        );
        c.morale = clamp(c.morale + foodPenalty + waterPenalty, 0, 100);
        c.trust = clamp(
          c.trust + (next.resources.water === 0 || next.resources.food === 0 ? -5 : 1),
          0,
          100
        );
      }
      if (next.resources.food === 0 && next.resources.water === 0) {
        next.survivor.health = clamp(next.survivor.health - 12, 0, 100);
      }

      // Step 5: Maintenance, hazard & deterministic weather roll
      const weatherRoll = nextLastHumanFloat(next.seed, next.rngCursor);
      next.rngCursor = weatherRoll.nextCursor;
      const weathers: WeatherCondition[] = [
        'Clear Dust',
        'Solar Haze',
        'Storm Front',
        'Frost Drift',
      ];
      next.weather = weathers[Math.floor(weatherRoll.value * weathers.length)] ?? 'Clear Dust';

      // Step 6: Advance active research & check policy expiries
      if (next.activeResearchId) {
        const proj = next.research.find((r) => r.id === next.activeResearchId && !r.completed);
        if (proj) {
          proj.daysCompleted += 1;
          if (proj.daysCompleted >= proj.daysRequired) {
            proj.completed = true;
            next.activeResearchId = null;
            if (proj.id === 'res_interpretability') {
              next.nexus.singularitySignals.opacity = clamp(
                next.nexus.singularitySignals.opacity - 8,
                0,
                100
              );
              next.nexus.singularitySignals.alignmentDrift = clamp(
                next.nexus.singularitySignals.alignmentDrift - 6,
                0,
                100
              );
            }
            pushChronicle(
              next,
              'research',
              `Research Complete · ${proj.name}`,
              proj.summary,
              ['E-012']
            );
          }
        }
      }
      for (const pol of next.policies) {
        if (pol.active && next.day >= pol.expiryDay) {
          pol.active = false;
          pushChronicle(
            next,
            'governance',
            `Sunset Reached · ${pol.label}`,
            `Policy reached its scheduled expiry on Day ${pol.expiryDay} and automatically stood down.`,
            ['E-009']
          );
        }
      }

      // Step 7: Seeded event roll (Day 2 guarantees The Reservoir Ledger if not yet triggered)
      const nextDay = next.day + 1;
      if (
        nextDay >= 2 &&
        !next.events.some((e) => e.id === RESERVOIR_LEDGER_EVENT.id)
      ) {
        discoverEvidence(next, ['E-014', 'E-019']);
        next.events.unshift({
          ...cloneState(RESERVOIR_LEDGER_EVENT),
          dayTriggered: nextDay,
        });
        pushChronicle(
          next,
          'crisis',
          `Alert · ${RESERVOIR_LEDGER_EVENT.title}`,
          'Sensor telemetry (E-014) conflicts with maintenance log (E-019). Decision required.',
          ['E-014', 'E-019']
        );
      } else {
        const evRoll = nextLastHumanFloat(next.seed, next.rngCursor);
        next.rngCursor = evRoll.nextCursor;
        const unresolvedCount = next.events.filter((e) => e.resolvedChoiceId === null).length;
        if (unresolvedCount < 2 && evRoll.value < 0.65) {
          const unused = SEEDED_EVENT_POOL.filter(
            (poolEv) => !next.events.some((existing) => existing.id === poolEv.id)
          );
          if (unused.length > 0) {
            const pick = unused[Math.floor(evRoll.value * unused.length) % unused.length];
            next.events.unshift({
              ...cloneState(pick),
              dayTriggered: nextDay,
              resolvedChoiceId: null,
              resolvedDay: null,
            });
            discoverEvidence(next, pick.evidenceIds);
            pushChronicle(next, 'crisis', `Event · ${pick.title}`, pick.summary, pick.evidenceIds);
          }
        }
      }

      // Step 8: Relationships, singularity signals, progression & failure/victory check
      if (next.nexus.authority >= 60) {
        next.nexus.singularitySignals.opacity = clamp(
          next.nexus.singularitySignals.opacity + 3,
          0,
          100
        );
        next.nexus.singularitySignals.alignmentDrift = clamp(
          next.nexus.singularitySignals.alignmentDrift + 2,
          0,
          100
        );
      }
      next.day = nextDay;
      const avgTrust =
        next.cohorts.reduce((sum, c) => sum + c.trust, 0) / next.cohorts.length;
      if (next.survivor.health <= 0 || avgTrust <= 10) {
        next.status = 'failed';
        next.failureReason =
          next.survivor.health <= 0
            ? 'Survivor medical collapse due to prolonged exposure and scarcity.'
            : 'Basin cohort trust fell below quorum; settlement compact dissolved.';
      } else if (next.day >= next.maxDays && next.status === 'active') {
        // Auto-conclude Act/Slice at Day 20 based on governance profile
        const autoEnding =
          next.nexus.revokedCount >= 2
            ? 'low_network_path'
            : next.nexus.authority >= 65
            ? 'high_delegation_technocracy'
            : next.nexus.authority >= 35
            ? 'federated_partnership'
            : 'human_compact';
        next.selectedEnding = autoEnding;
        next.status = 'won';
        next.stage = 6;
        next.stageLabel = STAGE_LABELS[6];
      }

      // Step 9: Chronicle daily summary
      actionLabel = `Advanced to Day ${next.day}`;
      pushChronicle(
        next,
        'field',
        `Day ${next.day} · ${next.weather}`,
        `Stockpile — Food:${next.resources.food} Water:${next.resources.water} Energy:${next.resources.energy} Materials:${next.resources.materials}`,
        []
      );
      break;
    }
  }

  refreshStageAndEconomy(next);
  const postChecksum = computeLastHumanChecksum(next);
  next.stateChecksum = postChecksum;

  next.commandHistory.push({
    seq: next.commandHistory.length + 1,
    day: prevState.day,
    command,
    preChecksum,
    postChecksum,
  });

  pushReceipt(
    next,
    receipts,
    command.type,
    actionLabel,
    preChecksum,
    postChecksum,
    resourceDelta,
    evidenceUsed,
    trustDeltaApplied,
    authorityDeltaApplied
  );
  // Ensure final checksum includes receipt updates? Wait — stateHashPayload intentionally excludes commandHistory & receipts so pre/post hash reflects canonical world state cleanly!
  next.stateChecksum = computeLastHumanChecksum(next);

  return {
    state: next,
    receipts,
    rejectedReason: null,
  };
}

export function rewindLastHumanToDay(
  seed: number,
  difficulty: DifficultyLevel,
  background: SurvivorBackground,
  commandHistory: LastHumanCommandRecord[],
  targetDay: number
): LastHumanState {
  let s = createInitialLastHumanState(seed, difficulty, background);
  for (const entry of commandHistory) {
    if (entry.day >= targetDay) break;
    const res = transitionLastHuman(s, entry.command);
    s = res.state;
  }
  return s;
}

export async function replayAndVerifyLastHuman(
  seed: number,
  difficulty: DifficultyLevel,
  background: SurvivorBackground,
  commands: GameCommand[]
): Promise<{
  finalState: LastHumanState;
  finalSha256: string;
  checkpointMatches: boolean;
}> {
  let s = createInitialLastHumanState(seed, difficulty, background);
  for (const cmd of commands) {
    const res = transitionLastHuman(s, cmd);
    s = res.state;
  }
  const finalSha256 = await computeLastHumanSha256(s);
  return {
    finalState: s,
    finalSha256,
    checkpointMatches: s.stateChecksum === computeLastHumanChecksum(s),
  };
}

export function exportLastHumanSave(state: LastHumanState): LastHumanSaveEnvelope {
  return {
    schemaVersion: state.version,
    seed: state.seed,
    difficulty: state.difficulty,
    background: state.survivor.background,
    commands: state.commandHistory.map((h) => h.command),
    expectedFinalChecksum: state.stateChecksum,
    exportedDay: state.day,
  };
}

export function importLastHumanSave(rawJson: string): {
  state: LastHumanState | null;
  verified: boolean;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<LastHumanSaveEnvelope>;
    if (
      typeof parsed.seed !== 'number' ||
      !Array.isArray(parsed.commands) ||
      !parsed.difficulty ||
      !parsed.background
    ) {
      return { state: null, verified: false, error: 'Malformed Last Human save envelope.' };
    }
    let s = createInitialLastHumanState(parsed.seed, parsed.difficulty, parsed.background);
    for (const cmd of parsed.commands) {
      const res = transitionLastHuman(s, cmd);
      s = res.state;
    }
    const verified =
      !parsed.expectedFinalChecksum || s.stateChecksum === parsed.expectedFinalChecksum;
    return { state: s, verified };
  } catch (err) {
    return {
      state: null,
      verified: false,
      error: err instanceof Error ? err.message : 'Failed to parse save JSON.',
    };
  }
}
