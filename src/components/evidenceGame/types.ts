export type EvidenceClassification = 'DOCUMENTED' | 'DISPUTED' | 'SYMBOLIC' | 'UNSUPPORTED';

export type HistoricalEra = 'ALL' | 'ANCIENT' | 'MEDIEVAL' | 'COLONIAL' | 'MODERN' | 'SECRET_SOCIETIES' | 'ARCHITECTURE' | 'WAR_AND_POWER';

export interface WorldRegionLocation {
  id: string;
  name: string;
  region: 'North America' | 'Mesoamerica' | 'South America' | 'Europe' | 'Africa' | 'Asia' | 'Modern World';
  era: HistoricalEra;
  classification: EvidenceClassification;
  coordinates: { x: number; y: number };
  topics: string[];
  summary: string;
  historicalContext: string;
  questionsToPonder: string[];
  keyEvidenceItems: string[];
}

export interface ArtifactData {
  id: string;
  title: string;
  subtitle: string;
  era: string;
  location: string;
  architectOrSource: string;
  date: string;
  archiveSource: string;
  type: 'Architecture' | 'Engineering' | 'Newspapers' | 'City Records' | 'Photographs' | 'Eyewitness Accounts';
  imageUrl?: string;
  description: string;
  mysteryPrompt: string;
  verifiedDetails: string[];
  userClassification?: EvidenceClassification;
  aiAnalysis: string;
}

export interface HypothesisNode {
  id: string;
  title: string;
  type: 'People' | 'Places' | 'Events' | 'Evidence' | 'Contradictions';
  x: number;
  y: number;
  description: string;
}

export interface HypothesisLink {
  fromId: string;
  toId: string;
  label?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  origin: string;
  classification: EvidenceClassification;
  description: string;
  categoryBadge?: string;
  isSynthesized?: boolean;
}

export interface CombineRecipe {
  itemA: string;
  itemB: string;
  result: InventoryItem;
  discoveryNote: string;
}

export interface GameRoomNode {
  id: string;
  title: string;
  eraLabel: string;
  regionLabel: string;
  description: string;
  inspectDetail: string;
  takeableItemId: string;
  openableTarget: string;
  openResult: string;
  exits: Record<string, string>;
}

export type VerdictCategory =
  | 'Established Facts'
  | 'Mixed Interpretation'
  | 'Unresolved'
  | 'Conspiracy Overreach';

export interface VerdictClaim {
  id: string;
  statement: string;
  source: string;
  expectedCategory: VerdictCategory;
  rationale: string;
}

export interface GiantsLoreEntry {
  id: string;
  title: string;
  tradition: 'Biblical & Near Eastern' | 'Geological & South Asian' | 'Paleontology' | 'North American Archaeology';
  summary: string;
  keyPoints: string[];
  empiricalStatus: string;
  quizQuestion: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface MaterialShaderSpec {
  semantic: string;
  framework: 'MDLMaterial' | 'SCNShadable';
  summary: string;
  defaultRange: string;
}
