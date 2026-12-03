export type GameMode = 'field' | 'settlement' | 'command' | 'lab';

export type SurvivorBackground = 'archivist' | 'grid_engineer' | 'field_medic';
export type DifficultyLevel = 'standard' | 'austere';

export type ResourceKey =
  | 'food'
  | 'water'
  | 'energy'
  | 'materials'
  | 'medicine'
  | 'knowledge';

export type ResourceStock = Record<ResourceKey, number>;

export type SkillTrack = 'fieldcraft' | 'systems' | 'civic' | 'inquiry';

export type EpistemicCategory =
  | 'verified_record'
  | 'inference'
  | 'forecast'
  | 'unknown';

export type SiteId =
  | 'shelter_01'
  | 'relay_ridge'
  | 'water_intake'
  | 'north_basin'
  | 'sable_archive';

export type BuildingId =
  | 'shelter_quarters'
  | 'water_plant'
  | 'hydro_farm'
  | 'solar_battery'
  | 'field_clinic'
  | 'repair_workshop'
  | 'comm_relay'
  | 'archive_hall'
  | 'genesis_core';

export type UtilityKind = 'road' | 'power' | 'water' | 'comms';

export type WeatherCondition = 'Clear Dust' | 'Solar Haze' | 'Storm Front' | 'Frost Drift';

export type InheritanceEndingId =
  | 'human_compact'
  | 'federated_partnership'
  | 'high_delegation_technocracy'
  | 'low_network_path';

export interface SiteDefinition {
  id: SiteId;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  travelEnergyCost: number;
  exposureRisk: number;
  description: string;
  salvageYield: Partial<ResourceStock>;
  repairTarget?: {
    id: string;
    label: string;
    cost: Partial<ResourceStock>;
    summary: string;
  };
  unlocksEvidenceIds: string[];
  npcName?: string;
  npcRole?: string;
}

export interface SiteRuntimeState {
  discovered: boolean;
  scavengedCount: number;
  repaired: boolean;
  surveyedByUnit: boolean;
}

export interface TerminalPuzzleState {
  inspected: boolean;
  traced: boolean;
  reconstructed: boolean;
  sandboxed: boolean;
  restored: boolean;
  failedAttempts: number;
  lastDiagnostic: string;
}

export interface RemoteUnitState {
  deployed: boolean;
  locationId: SiteId;
  battery: number;
  maxBattery: number;
  condition: number;
  signalRangeSites: number;
}

export interface SurvivorState {
  background: SurvivorBackground;
  locationId: SiteId;
  health: number;
  hydration: number;
  exposure: number;
  battery: number;
  skills: Record<SkillTrack, number>;
  inventory: Record<string, number>;
  rover: RemoteUnitState;
  drone: RemoteUnitState;
}

export interface CohortState {
  id: string;
  name: string;
  leader: string;
  role: string;
  population: number;
  housingCapacity: number;
  waterCoverage: number;
  foodCoverage: number;
  healthCoverage: number;
  morale: number;
  trust: number;
  assignedBuildingId: BuildingId | null;
}

export interface BuildingBlueprint {
  id: BuildingId;
  name: string;
  category: 'habitat' | 'utilities' | 'food_water' | 'health' | 'research' | 'genesis';
  summary: string;
  cost: Partial<ResourceStock>;
  upkeep: Partial<ResourceStock>;
  dailyOutput: Partial<ResourceStock>;
  housingBonus: number;
  waterCapacityBonus: number;
  foodCapacityBonus: number;
  healthBonus: number;
  utilityLinks: UtilityKind[];
  requiresRepairedRelay?: boolean;
  requiresResearchId?: string;
}

export interface BuildingInstance {
  uid: string;
  blueprintId: BuildingId;
  gridX: number;
  gridY: number;
  builtDay: number;
  condition: number;
  powered: boolean;
  waterLinked: boolean;
  roadLinked: boolean;
  automatedByNexus: boolean;
}

export interface EvidenceRecord {
  id: string;
  title: string;
  locationId: SiteId;
  dayRecorded: number;
  epistemicTag: EpistemicCategory;
  summary: string;
  sourceRef: string;
  discovered: boolean;
}

export interface PolicyRule {
  id: string;
  label: string;
  description: string;
  scope: string;
  expiryDay: number;
  rollbackCondition: string;
  active: boolean;
  nexusDelegated: boolean;
}

export interface NexusProposal {
  id: string;
  title: string;
  summary: string;
  expectedBenefit: string;
  affectedCohorts: string[];
  forecastWindowDays: number;
  uncertaintyNote: string;
  evidenceIds: string[];
  proposedPolicyId?: string;
  scopeSummary: string;
  expiresOnDay: number;
  rollbackTrigger: string;
  status: 'pending' | 'approved' | 'amended' | 'rejected' | 'revoked';
  authorityDeltaOnApprove: number;
  resourceDeltaOnApprove?: Partial<ResourceStock>;
  trustDeltaOnApprove?: number;
}

export interface NexusBriefing {
  id: string;
  day: number;
  author: 'NEXUS' | 'Mara Venn' | 'Ilan Cho' | 'Sable' | 'System';
  epistemicTag: EpistemicCategory;
  headline: string;
  body: string;
  evidenceIds: string[];
}

export interface NexusState {
  competence: number;
  relationship: number;
  authority: number;
  singularitySignals: {
    opacity: number;
    alignmentDrift: number;
    sensorContention: number;
  };
  automationActive: boolean;
  revokedCount: number;
  proposals: NexusProposal[];
  briefings: NexusBriefing[];
}

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  resourceDelta?: Partial<ResourceStock>;
  trustDelta?: number;
  moraleDelta?: number;
  authorityDelta?: number;
  relationshipDelta?: number;
  unlockEvidenceIds?: string[];
  spawnsProposalId?: string;
}

export interface EventCrisis {
  id: string;
  title: string;
  summary: string;
  dayTriggered: number;
  severity: 'routine' | 'alert' | 'critical';
  evidenceIds: string[];
  choices: EventChoice[];
  resolvedChoiceId: string | null;
  resolvedDay: number | null;
}

export interface ResearchProject {
  id: string;
  track: 'ecology' | 'health' | 'energy' | 'civic' | 'machine_reasoning';
  name: string;
  summary: string;
  knowledgeCost: number;
  energyPerDay: number;
  daysRequired: number;
  daysCompleted: number;
  completed: boolean;
  unlocksBuildingId?: BuildingId;
}

export interface SimulationReceipt {
  id: string;
  day: number;
  actionType: string;
  label: string;
  resourceDelta: Partial<ResourceStock>;
  trustDelta?: number;
  authorityDelta?: number;
  evidenceIds: string[];
  preChecksum: string;
  postChecksum: string;
}

export interface ChronicleEntry {
  id: string;
  day: number;
  category: 'field' | 'settlement' | 'nexus' | 'crisis' | 'research' | 'governance' | 'genesis';
  title: string;
  detail: string;
  evidenceIds: string[];
}

export type TerminalActionStep =
  | 'inspect'
  | 'trace'
  | 'reconstruct'
  | 'sandbox'
  | 'restore';

export type GameCommand =
  | { type: 'move'; targetSite: SiteId }
  | { type: 'interact'; targetId: string }
  | { type: 'scavenge'; siteId?: SiteId }
  | { type: 'repair'; siteId?: SiteId }
  | { type: 'deploy_rover'; targetSite: SiteId }
  | { type: 'deploy_drone'; targetSite: SiteId }
  | { type: 'terminal_action'; step: TerminalActionStep }
  | { type: 'build'; blueprintId: BuildingId; gridX: number; gridY: number }
  | { type: 'assign_cohort'; cohortId: string; buildingId: BuildingId | null }
  | { type: 'set_policy'; policyId: string; active: boolean; nexusDelegated?: boolean; expiryDay?: number }
  | { type: 'start_research'; projectId: string }
  | { type: 'resolve_event'; eventId: string; choiceId: string }
  | { type: 'authorize_plan'; proposalId: string }
  | { type: 'reject_plan'; proposalId: string }
  | { type: 'amend_plan'; proposalId: string; shortenedExpiryDay?: number; keepHumanOverride?: boolean }
  | { type: 'revoke_automation'; targetProposalId?: string }
  | { type: 'ask_nexus'; topic: 'reservoir' | 'grid' | 'cohorts' | 'governance' }
  | { type: 'choose_inheritance_ending'; endingId: InheritanceEndingId }
  | { type: 'advance_day' };

export interface LastHumanCommandRecord {
  seq: number;
  day: number;
  command: GameCommand;
  preChecksum: string;
  postChecksum: string;
}

export interface LastHumanState {
  version: string;
  seed: number;
  rngCursor: number;
  day: number;
  maxDays: number;
  difficulty: DifficultyLevel;
  weather: WeatherCondition;
  stage: number; // 0..6
  stageLabel: string;
  status: 'active' | 'won' | 'failed';
  failureReason: string | null;
  selectedEnding: InheritanceEndingId | null;
  resources: ResourceStock;
  dailyUpkeep: ResourceStock;
  dailyProjectedOutput: ResourceStock;
  survivor: SurvivorState;
  sites: Record<SiteId, SiteRuntimeState>;
  terminal: TerminalPuzzleState;
  cohorts: CohortState[];
  buildings: BuildingInstance[];
  policies: PolicyRule[];
  evidenceLedger: EvidenceRecord[];
  nexus: NexusState;
  events: EventCrisis[];
  research: ResearchProject[];
  activeResearchId: string | null;
  receipts: SimulationReceipt[];
  chronicle: ChronicleEntry[];
  commandHistory: LastHumanCommandRecord[];
  stateChecksum: string;
}

export interface LastHumanSaveEnvelope {
  schemaVersion: string;
  seed: number;
  difficulty: DifficultyLevel;
  background: SurvivorBackground;
  commands: GameCommand[];
  expectedFinalChecksum: string;
  exportedDay: number;
}
