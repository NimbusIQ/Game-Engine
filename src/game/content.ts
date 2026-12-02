import { getCompiledBridgeEvents } from '../truthLayer/registry';
import { Action, CityState, Event } from './types';

export const RULESET_VERSION = '1.0.0-nexus';
export const CONTENT_VERSION = '2026.12-tl1';
export const MAX_CAMPAIGN_YEARS = 20;
export const MAX_DIRECTIVES_PER_YEAR = 3;

export const INITIAL_CITIES: CityState[] = [
  {
    id: 'aurion_solis',
    name: 'Solis Prime',
    specialty: 'Imperial Governance & Commerce',
    populationShare: 0.42,
    level: 2,
    annualYield: { treasury: 18, food: 6, water: 6, energy: 8 },
    integrity: 92,
  },
  {
    id: 'aurion_aquifer',
    name: 'Valen Reach',
    specialty: 'Hydro-Agrarian Basin',
    populationShare: 0.34,
    level: 1,
    annualYield: { treasury: 6, food: 22, water: 20, energy: 4 },
    integrity: 88,
  },
  {
    id: 'aurion_foundry',
    name: 'Aethelgard Foundry',
    specialty: 'Energy Grids & Applied Research',
    populationShare: 0.24,
    level: 1,
    annualYield: { treasury: 10, food: 4, water: 4, energy: 22 },
    integrity: 90,
  },
];

export const STRATEGIC_PROJECTS: Action[] = [
  {
    id: 'aqua_grid',
    name: 'Aqua Grid',
    category: 'infrastructure',
    description:
      'Construct pressurized desert aqueducts and desalination conduits across Valen Reach, stabilizing water and food yields.',
    cost: { treasury: 28, energy: 10 },
    resourceDelta: { water: 16, food: 6 },
    metricDelta: { stability: 5, economy: 4 },
    annualYieldBonus: { water: 8, food: 4 },
    targetCityId: 'aurion_aquifer',
    repeatable: false,
  },
  {
    id: 'helios_array',
    name: 'Helios Reactor Array',
    category: 'technology',
    description:
      'Deploy high-density polyphase solar-thermal collectors at Aethelgard Foundry to power advanced fabrication.',
    cost: { treasury: 32, water: 6 },
    resourceDelta: { energy: 18 },
    metricDelta: { technology: 8, economy: 5 },
    annualYieldBonus: { energy: 9, treasury: 4 },
    targetCityId: 'aurion_foundry',
    repeatable: false,
  },
  {
    id: 'terraced_agrisystems',
    name: 'Terraced Agrisystems',
    category: 'infrastructure',
    description:
      'Expand vertical nutrient farms around Solis Prime and Valen Reach to buffer against crop blights.',
    cost: { treasury: 24, water: 8, energy: 6 },
    resourceDelta: { food: 18, population: 4 },
    metricDelta: { stability: 4, loyalty: 4 },
    annualYieldBonus: { food: 7 },
    targetCityId: 'aurion_aquifer',
    repeatable: true,
    cooldownYears: 2,
  },
  {
    id: 'aegis_bastion',
    name: 'Aegis Perimeter Bastion',
    category: 'defense',
    description:
      'Fortify orbital-linked frontier bastions along the Valkar demarcation line, raising deterrence.',
    cost: { treasury: 30, energy: 12 },
    resourceDelta: {},
    metricDelta: { military: 11, stability: 4 },
    targetCityId: 'aurion_foundry',
    repeatable: true,
    cooldownYears: 2,
  },
  {
    id: 'civic_charter',
    name: 'Imperial Civic Charter',
    category: 'society',
    description:
      'Guarantee municipal water rations, guild apprenticeships, and open archival courts across all three cities.',
    cost: { treasury: 22, food: 6 },
    resourceDelta: { population: 3 },
    metricDelta: { loyalty: 10, stability: 8 },
    targetCityId: 'aurion_solis',
    repeatable: true,
    cooldownYears: 2,
  },
  {
    id: 'enclave_treaty',
    name: 'Border Enclave Accord',
    category: 'diplomacy',
    description:
      'Broker metered water-for-ore tariff corridors with Valkar frontier governors to reduce border tension.',
    cost: { treasury: 20, water: 6 },
    resourceDelta: { treasury: 28 },
    metricDelta: { economy: 7, loyalty: 2 },
    repeatable: true,
    cooldownYears: 2,
  },
  {
    id: 'truthlayer_archive',
    name: 'TruthLayer Sovereign Archive',
    category: 'technology',
    description:
      'Institutionalize primary-source telemetry and cryptographic state ledgers, accelerating scientific compounding.',
    cost: { treasury: 26, energy: 10 },
    resourceDelta: {},
    metricDelta: { technology: 12, stability: 5 },
    minTech: 35,
    repeatable: false,
  },
  {
    id: 'emergency_reserve',
    name: 'Emergency Reserve Mobilization',
    category: 'emergency',
    description:
      'Draw strategic cisterns and emergency rations immediately to halt unrest or resource collapse.',
    cost: { treasury: 14 },
    resourceDelta: { food: 14, water: 14, energy: 10 },
    metricDelta: { stability: 7, loyalty: 3 },
    repeatable: true,
    cooldownYears: 1,
  },
];

export const BASE_EVENT_DECK: Event[] = [
  {
    id: 'protein_blight',
    title: 'Protein Blight Outbreak',
    summary:
      'A fungal pathogen sweeps northern grain and legume silos, sharply reducing annual reserves unless agrarian grids hold.',
    severity: 'crisis',
    resourceDelta: { food: -18, water: -4 },
    metricDelta: { stability: -6, loyalty: -4 },
  },
  {
    id: 'aquifer_drawdown',
    title: 'Basin Aquifer Drawdown',
    summary:
      'Prolonged dry winds drop artesian table pressure across Valen Reach, straining energy pumps.',
    severity: 'warning',
    resourceDelta: { water: -16, energy: -5 },
    metricDelta: { economy: -4, stability: -3 },
  },
  {
    id: 'solar_grid_boom',
    title: 'Ionospheric Clear Window',
    summary:
      'Optimal atmospheric clarity boosts collector efficiency and lowers heating demand across Aethelgard.',
    severity: 'opportunity',
    resourceDelta: { energy: 16, treasury: 10 },
    metricDelta: { economy: 5, technology: 4 },
  },
  {
    id: 'frontier_trade_surge',
    title: 'Trans-Basin Trade Caravan',
    summary:
      'Independent merchant syndicates clear tariff corridors into Solis Prime with surplus grain and bullion.',
    severity: 'opportunity',
    resourceDelta: { treasury: 22, food: 8 },
    metricDelta: { economy: 6, loyalty: 3 },
  },
  {
    id: 'valkar_incursion_probe',
    title: 'Valkar Mechanized Probe',
    summary:
      'Valkar Dominion reconnaissance columns test Aurion perimeter telemetry along the eastern ridge.',
    severity: 'crisis',
    resourceDelta: { energy: -8, treasury: -10 },
    metricDelta: { military: -5, stability: -5 },
  },
  {
    id: 'civic_renaissance',
    title: 'Civic Polymath Guilds',
    summary:
      'Apprenticeships in Solis Prime yield urban sanitation and engineering breakthroughs.',
    severity: 'opportunity',
    resourceDelta: { population: 5, water: 6 },
    metricDelta: { loyalty: 6, technology: 6 },
  },
];

export interface ValkarMoveDef {
  id: string;
  label: string;
  detail: string;
  tensionDelta: number;
  aggressionDelta: number;
  aurionResourceDelta: Partial<Record<'treasury' | 'food' | 'water' | 'energy', number>>;
  aurionMetricDelta: Partial<Record<'stability' | 'economy' | 'military', number>>;
  valkarDelta: { treasury?: number; military?: number; technology?: number };
}

export const VALKAR_MOVES: ValkarMoveDef[] = [
  {
    id: 'border_probe',
    label: 'Armored Ridge Probe',
    detail: 'Valkar skirmishers probe outer sensor pylons, forcing Aurion patrol expenditure.',
    tensionDelta: 7,
    aggressionDelta: 5,
    aurionResourceDelta: { energy: -4, treasury: -5 },
    aurionMetricDelta: { stability: -2 },
    valkarDelta: { military: 4 },
  },
  {
    id: 'resource_embargo',
    label: 'Northern Freight Tariff',
    detail: 'Valkar customs blockade slows regional metal and water-pipe shipments.',
    tensionDelta: 5,
    aggressionDelta: 2,
    aurionResourceDelta: { treasury: -8 },
    aurionMetricDelta: { economy: -3 },
    valkarDelta: { treasury: 8 },
  },
  {
    id: 'industrial_mobilization',
    label: 'Foundry Conscription Drive',
    detail: 'Valkar expands heavy munitions foundries and energy reserves.',
    tensionDelta: 4,
    aggressionDelta: 6,
    aurionResourceDelta: {},
    aurionMetricDelta: {},
    valkarDelta: { military: 6, technology: 3, treasury: -6 },
  },
  {
    id: 'diplomatic_feint',
    label: 'Enclave Envoy Exchange',
    detail: 'Valkar proposes limited hydrological data sharing along the shared watershed.',
    tensionDelta: -6,
    aggressionDelta: -4,
    aurionResourceDelta: { water: 4, treasury: 4 },
    aurionMetricDelta: { stability: 2 },
    valkarDelta: { treasury: 4, technology: 2 },
  },
  {
    id: 'sabotage_grid',
    label: 'Relay Grid Interference',
    detail: 'Directed signal jamming degrades Aethelgard power routing efficiency.',
    tensionDelta: 8,
    aggressionDelta: 5,
    aurionResourceDelta: { energy: -7 },
    aurionMetricDelta: { stability: -3 },
    valkarDelta: { technology: 3 },
  },
];

export function buildCombinedEventDeck(): Event[] {
  const bridgeEvents: Event[] = getCompiledBridgeEvents().map((entry) => ({
    id: entry.modifier.eventId,
    title: entry.modifier.eventTitle,
    summary: entry.modifier.eventSummary,
    severity: 'truthlayer',
    resourceDelta: entry.modifier.resourceDelta,
    metricDelta: entry.modifier.metricDelta,
    truthLayerSource: {
      recordId: entry.recordId,
      provenance: entry.provenance,
      archiveReference: entry.archiveReference,
      shortHash: entry.shortHash,
    },
  }));

  return [...BASE_EVENT_DECK, ...bridgeEvents];
}
