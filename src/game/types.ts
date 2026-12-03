export type ResourceKey = 'treasury' | 'population' | 'food' | 'water' | 'energy';
export type MetricKey = 'stability' | 'loyalty' | 'economy' | 'technology' | 'military';

export type ProjectCategory =
  | 'infrastructure'
  | 'technology'
  | 'diplomacy'
  | 'defense'
  | 'society'
  | 'emergency';

export type Resources = Record<ResourceKey, number>;
export type Metrics = Record<MetricKey, number>;

export interface CityState {
  id: string;
  name: string;
  specialty: string;
  populationShare: number;
  level: number;
  annualYield: Partial<Resources>;
  integrity: number; // 0-100
}

export interface Action {
  id: string;
  name: string;
  category: ProjectCategory;
  description: string;
  cost: Partial<Resources>;
  resourceDelta: Partial<Resources>;
  metricDelta: Partial<Metrics>;
  annualYieldBonus?: Partial<Resources>;
  targetCityId?: string;
  minTech?: number;
  repeatable: boolean;
  cooldownYears?: number;
}

export interface Event {
  id: string;
  title: string;
  summary: string;
  severity: 'opportunity' | 'warning' | 'crisis' | 'truthlayer';
  resourceDelta: Partial<Resources>;
  metricDelta: Partial<Metrics>;
  truthLayerSource?: {
    recordId: string;
    provenance: 'verified' | 'contested' | 'unknown' | 'fictionalized';
    archiveReference: string;
    shortHash: string;
  };
}

export interface RivalEmpireState {
  name: string;
  treasury: number;
  military: number;
  technology: number;
  aggression: number; // 0-100
  diplomacyTension: number; // 0-100
  lastMoveId: string;
  lastMoveLabel: string;
}

export interface CampaignLogEntry {
  year: number;
  kind: 'directive' | 'event' | 'valkar' | 'balance' | 'outcome' | 'truthlayer';
  title: string;
  detail: string;
  checksum: string;
}

export type ScenarioId = 'standard' | 'arid_crisis' | 'valkar_escalation';

export type GameCommand =
  | {
      type: 'AUTHORIZE_DIRECTIVE';
      actionId: string;
    }
  | {
      type: 'APPLY_TRUTHLAYER_PRECEDENT';
      recordId: string;
    }
  | {
      type: 'ADVANCE_YEAR';
    };

export interface RecordedCommand {
  index: number;
  year: number;
  command: GameCommand;
}

export interface CheckpointHash {
  year: number;
  rngCursor: number;
  quickHash: string;
  sha256: string;
}

export type CampaignStatus = 'active' | 'victory_hegemony' | 'victory_accord' | 'failed_collapse' | 'failed_conquest';

export interface WorldState {
  rulesetVersion: string;
  contentVersion: string;
  scenarioId: ScenarioId;
  seed: number;
  rngCursor: number;
  year: number;
  maxYears: number;
  directivesUsedThisYear: number;
  maxDirectivesPerYear: number;
  status: CampaignStatus;
  outcomeReason: string | null;
  empireName: 'Aurion Imperium';
  resources: Resources;
  lastAnnualNet: Resources;
  metrics: Metrics;
  cities: CityState[];
  completedOneTimeProjects: string[];
  appliedTruthLayerIds: string[];
  projectCooldowns: Record<string, number>;
  valkar: RivalEmpireState;
  activeEvent: Event | null;
  commandHistory: RecordedCommand[];
  log: CampaignLogEntry[];
  stateChecksum: string;
}

export interface ReplayManifest {
  manifestVersion: string;
  rulesetVersion: string;
  contentVersion: string;
  scenarioId?: ScenarioId;
  seed: number;
  finalYear: number;
  finalRngCursor: number;
  finalStateChecksum: string;
  commands: RecordedCommand[];
  checkpoints: CheckpointHash[];
}

export interface Advice {
  summary: string;
  recommendedActionIds: string[];
  rejectedActionIds?: string[];
  resourceRisks: string[];
  truthLayerContext: string;
  confidence: number; // 0-100
  model: string;
  generatedAt: string;
}

export interface AgentDecision {
  primaryActionId: string | null;
  secondaryActionIds: string[];
  reasoning: string;
  expectedOutcome: string;
  allowlistValidated: boolean;
  advice: Advice;
}
