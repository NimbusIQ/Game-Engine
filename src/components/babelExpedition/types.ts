export type CrewRole = 'Epigrapher' | 'SIGINT Operative' | 'Systems Architect' | 'Field Naturalist';

export interface CrewMember {
  id: string;
  name: string;
  role: CrewRole;
  stamina: number;
  maxStamina: number;
  specialty: string;
  status: 'Active' | 'Fatigued' | 'Compromised';
}

export interface RigState {
  hull: number;
  fuel: number;
  cipherBandwidth: number;
  stealth: number;
  syndicateAlert: number;
  dispersalTrust: number;
  milesCovered: number;
}

export interface AstTreeNode {
  id: string;
  label: string;
  token: string;
  kind: 'root' | 'syntax_valid' | 'syndicate_hook' | 'leaf_data';
  parentId: string | null;
  weight: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export interface AstPuzzleScenario {
  id: string;
  title: string;
  targetSystem: string;
  description: string;
  pruneBudget: number;
  nodes: AstTreeNode[];
}

export interface SemiticPuzzleScenario {
  id: string;
  title: string;
  interceptCode: string;
  clue: string;
  targetRoot: [string, string, string];
  availableConsonants: string[];
  targetBinyan: 'Paal (Simple Active)' | 'Piel (Intensive)' | 'Hiphil (Causative)';
  targetOrder: 'VSO' | 'SVO';
  decodedTranslation: string;
}

export interface EncounterChoice {
  id: string;
  label: string;
  detail: string;
  requiresHack?: 'ast' | 'semitic';
  effects: {
    fuelDelta: number;
    hullDelta: number;
    stealthDelta: number;
    syndicateDelta: number;
    dispersalDelta: number;
    milesDelta: number;
  };
  outcomeText: string;
}

export interface ExpeditionWaypoint {
  id: string;
  name: string;
  region: string;
  coordinates: string;
  summary: string;
  choices: EncounterChoice[];
}
