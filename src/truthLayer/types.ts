export type ProvenanceStatus = 'verified' | 'contested' | 'unknown' | 'fictionalized';

export type ArchiveCategory =
  | 'Architecture'
  | 'Religion'
  | 'Secret Societies'
  | 'Population & Census'
  | 'Migration'
  | 'War & Empires'
  | 'Science & Technology'
  | 'Art & Symbolism';

export type ClaimSupportStatus = 'documented' | 'disputed' | 'unsupported' | 'symbolic';

export interface TruthLayerClaim {
  claimId: string;
  statement: string;
  status: ClaimSupportStatus;
  sourceExcerpt: string;
}

export interface SovereignBridgeModifier {
  eventId: string;
  eventTitle: string;
  eventSummary: string;
  category: 'infrastructure' | 'society' | 'science' | 'crisis' | 'diplomacy';
  resourceDelta: Partial<Record<'treasury' | 'population' | 'food' | 'water' | 'energy', number>>;
  metricDelta: Partial<Record<'stability' | 'loyalty' | 'economy' | 'technology' | 'military', number>>;
}

export interface TruthLayerRecord {
  id: string;
  title: string;
  publisher: string;
  sourceDate: string;
  retrievedAt: string;
  license: string;
  provenance: ProvenanceStatus;
  category: ArchiveCategory;
  archiveReference: string;
  eraLabel: string;
  summary: string;
  claims: TruthLayerClaim[];
  /** Optional deterministic scenario modifier compiled into Sovereign Earth when provenance is verified/contested */
  sovereignBridge?: SovereignBridgeModifier;
}

export interface TruthLayerVerificationResult {
  id: string;
  sha256: string;
  shortHash: string;
  provenance: ProvenanceStatus;
  eligibleForCampaignBridge: boolean;
}
