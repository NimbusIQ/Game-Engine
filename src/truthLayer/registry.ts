import { canonicalStringify, fnv1aHex, sha256Hex } from './hash';
import {
  ArchiveCategory,
  TruthLayerRecord,
  TruthLayerVerificationResult,
} from './types';

export const ARCHIVE_CATEGORIES: ArchiveCategory[] = [
  'Architecture',
  'Religion',
  'Secret Societies',
  'Population & Census',
  'Migration',
  'War & Empires',
  'Science & Technology',
  'Art & Symbolism',
];

/**
 * Immutable curated historical & archival records.
 * Strict Epistemic Boundary: AI-generated commentary is NEVER entered into this registry.
 */
export const TRUTHLAYER_RECORDS: ReadonlyArray<TruthLayerRecord> = Object.freeze([
  {
    id: 'tl_meso_smallpox_1520',
    title: 'Mesoamerican Contact-Era Epidemic & Alliance Chronicles (1519–1521)',
    publisher: 'Florentine Codex (Book XII) & Mexican Demographic Archives',
    sourceDate: '1520–1577 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain / Archival Research Edition',
    provenance: 'verified',
    category: 'Population & Census',
    archiveReference: 'Biblioteca Medicea Laurenziana · MS Med. Palat. 220',
    eraLabel: '1519–1545 CE · Mesoamerica',
    summary:
      'Primary Nahuatl-Spanish accounts documenting the arrival of smallpox (~1520), severe demographic loss, Tlaxcalan military alliances, and tribute fragmentation—showing multi-causal political and biological collapse rather than mono-causal myth.',
    claims: [
      {
        claimId: 'sm_1',
        statement: 'Old World viral epidemics arrived in central Mesoamerica around 1520 CE.',
        status: 'documented',
        sourceExcerpt: 'Florentine Codex Book XII records the 1520 huey zahuatl outbreak in Tenochtitlan.',
      },
      {
        claimId: 'sm_2',
        statement: 'Indigenous military alliances (e.g., Tlaxcala) and tribute wars decisively shaped imperial collapse.',
        status: 'documented',
        sourceExcerpt: 'Cortes Cartas de Relacion & Lienzo de Tlaxcala detail tens of thousands of allied troops.',
      },
      {
        claimId: 'sm_3',
        statement: 'Exact pre-contact Basin of Mexico population totals remain between 10M and 25M across demographic models.',
        status: 'disputed',
        sourceExcerpt: 'Cook & Borah vs. Rosenblat paleodemographic boundary estimates diverge.',
      },
      {
        claimId: 'sm_4',
        statement: 'Complete collapse occurred solely from disease without warfare or political fragmentation.',
        status: 'unsupported',
        sourceExcerpt: 'Contradicted by documented siege warfare, naval brigantines, and tributary defections.',
      },
    ],
    sovereignBridge: {
      eventId: 'tl_evt_epidemic_protocol',
      eventTitle: 'TruthLayer Precedent: 1520 Quarantine & Civic Triage',
      eventSummary:
        'Imperial historians extract 16th-century urban pathogen containment lessons: medical provisioning preserves population and stability at an energy and treasury cost.',
      category: 'society',
      resourceDelta: { treasury: -12, food: 4, water: 6 },
      metricDelta: { stability: 6, loyalty: 5, technology: 3 },
    },
  },
  {
    id: 'tl_chicago_1893_fair',
    title: "1893 World's Columbian Exposition Construction & Salvage Ledgers",
    publisher: 'Library of Congress · Prints & Photographs Division',
    sourceDate: '1891–1894 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain (LOC Historic American Buildings Survey)',
    provenance: 'verified',
    category: 'Architecture',
    archiveReference: 'LOC Call No. LOT 11883 · Burnham & Root Papers',
    eraLabel: '1891–1894 CE · Chicago, USA',
    summary:
      'Architectural blueprints, structural steel truss orders, staff-plaster specifications, and Westinghouse polyphase AC contracts proving 200+ monumental exposition buildings were rapidly engineered temporary structures.',
    claims: [
      {
        claimId: 'wf_1',
        statement: 'Richard Morris Hunt and Daniel Burnham supervised prefabricated iron truss and staff-plaster construction.',
        status: 'documented',
        sourceExcerpt: 'Approved October 1891 construction schedules and Jackson Park freight receipts.',
      },
      {
        claimId: 'wf_2',
        statement: 'Nikola Tesla two-phase AC generators illuminated the 1893 Court of Honor.',
        status: 'documented',
        sourceExcerpt: 'Westinghouse Electric & Manufacturing Co. exposition contract records.',
      },
    ],
    sovereignBridge: {
      eventId: 'tl_evt_white_city_grid',
      eventTitle: 'TruthLayer Precedent: 1893 Exposition Polyphase Grid',
      eventSummary:
        'Engineers apply rapid prefabricated truss logistics and AC distribution insights from historic exposition records to expand energy and economy.',
      category: 'infrastructure',
      resourceDelta: { treasury: 18, energy: 14 },
      metricDelta: { economy: 7, technology: 6 },
    },
  },
  {
    id: 'tl_chaco_dendro_850',
    title: 'Chaco Canyon Pueblo Bonito Dendrochronology & Solar Survey',
    publisher: 'Laboratory of Tree-Ring Research · University of Arizona',
    sourceDate: '850–1250 CE (Analyzed 1929–2024)',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Open Academic Archival Metadata',
    provenance: 'verified',
    category: 'Architecture',
    archiveReference: 'NPS Chaco Culture Archive · CHCU-TR-850',
    eraLabel: '850–1250 CE · New Mexico',
    summary:
      'Over 200,000 felled ponderosa and spruce timbers dated via tree-ring chronology alongside Fajada Butte solstice alignments and 400-mile desert road networks.',
    claims: [
      {
        claimId: 'ch_1',
        statement: 'Pueblo Bonito multi-story stone rooms were engineered between 850 and 1150 CE.',
        status: 'documented',
        sourceExcerpt: 'Douglass & Dean dendrochronology master chronology for San Juan Basin timbers.',
      },
    ],
    sovereignBridge: {
      eventId: 'tl_evt_chaco_hydro',
      eventTitle: 'TruthLayer Precedent: Chaco Basin Hydro-Check Dams',
      eventSummary:
        'Arid-basin masonry channel engineering improves water capture efficiency across Valen Reach without high industrial overhead.',
      category: 'infrastructure',
      resourceDelta: { water: 16, food: 6 },
      metricDelta: { stability: 4, economy: 3 },
    },
  },
  {
    id: 'tl_bavarian_1776',
    title: 'Bavarian State Police Seizure Archives on the Order of the Illuminati',
    publisher: 'Bavarian State Archives (Bayerisches Hauptstaatsarchiv)',
    sourceDate: '1776–1787 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain Archival Transcript',
    provenance: 'verified',
    category: 'Secret Societies',
    archiveReference: 'Munich Staatsarchiv · Einige Originalschriften 1787',
    eraLabel: '1776–1787 CE · Bavaria',
    summary:
      'Seized letters, cipher aliases, and ducal suppression edicts confirming Adam Weishaupt founded the Order in Ingolstadt (1776) and Duke Charles Theodore outlawed it in 1785.',
    claims: [
      {
        claimId: 'bv_1',
        statement: 'Adam Weishaupt established the Bavarian Illuminati on May 1, 1776, and Bavarian edicts suppressed it in 1785.',
        status: 'documented',
        sourceExcerpt: 'Published seized correspondence (Einige Originalschriften, Munich 1787).',
      },
      {
        claimId: 'bv_2',
        statement: 'Operational Bavarian cells continuously steered modern global governments post-1790.',
        status: 'disputed',
        sourceExcerpt: 'Scholarly consensus attributes post-1790 claims largely to polemical pamphlets by Barruel & Robison.',
      },
    ],
  },
  {
    id: 'tl_vatican_1537',
    title: 'Papal Monitoring Decrees & In eminenti apostolatus (1537 / 1738)',
    publisher: 'Archivum Secretum / Apostolic Archive Registry',
    sourceDate: '1537 & 1738 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Archival Reference Extract',
    provenance: 'verified',
    category: 'Religion',
    archiveReference: 'Vatican Bullarium · Clement XII (1738)',
    eraLabel: '1537–1738 CE · Rome',
    summary:
      'Ecclesiastical bulls regulating secret oaths and architectural fraternities, demonstrating documented institutional surveillance alongside contested conspiracy lore.',
    claims: [
      {
        claimId: 'vt_1',
        statement: 'Papal Bull In eminenti (1738) formally prohibited Catholic participation in Masonic lodges.',
        status: 'documented',
        sourceExcerpt: 'Bullarium Romanum, April 28, 1738.',
      },
    ],
  },
  {
    id: 'tl_census_1850_us',
    title: 'Seventh Census of the United States (1850 Population & Industry Schedules)',
    publisher: 'U.S. Census Bureau / National Archives (NARA)',
    sourceDate: '1850 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain (U.S. Government Record)',
    provenance: 'verified',
    category: 'Population & Census',
    archiveReference: 'NARA Microfilm Publication M432',
    eraLabel: '1850 CE · North America',
    summary:
      'First federal census to enumerate every free individual by name, birthplace, occupation, and real-estate valuation, providing baseline demographic traceability.',
    claims: [
      {
        claimId: 'cn_1',
        statement: '1850 schedules provide household-level longitudinal evidence contradicting claims of vanished undocumented metropolises.',
        status: 'documented',
        sourceExcerpt: 'NARA M432 county-by-county enumerator sheets.',
      },
    ],
  },
  {
    id: 'tl_sanborn_fire_map',
    title: 'Sanborn Fire Insurance Map Series & Post-1871 Chicago Deed Logs',
    publisher: 'Sanborn Map Company / Library of Congress Geography & Map Division',
    sourceDate: '1871–1906 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain (LOC Map Collection)',
    provenance: 'contested',
    category: 'War & Empires',
    archiveReference: 'LOC Sanborn Fire Insurance Collection · Chicago Vol. 1',
    eraLabel: '1871–1906 CE · Urban Fires',
    summary:
      'Block-by-block masonry, timber, and hydrant insurance surveys documenting pre-fire structures and post-fire municipal deed consolidation across Chicago, Boston, and San Francisco.',
    claims: [
      {
        claimId: 'sf_1',
        statement: 'Detailed building material codes (pink brick, yellow frame, blue stone) confirm exact pre-fire footprints.',
        status: 'documented',
        sourceExcerpt: 'Sanborn color-key legend sheets (1886–1906).',
      },
      {
        claimId: 'sf_2',
        statement: 'Insurance syndicates and zoning reforms reshaped downtown land ownership after urban fires.',
        status: 'disputed',
        sourceExcerpt: 'Economic historians debate deliberate vs. opportunistic capital consolidation.',
      },
    ],
    sovereignBridge: {
      eventId: 'tl_evt_fire_codes',
      eventTitle: 'TruthLayer Precedent: Municipal Fire & Insurance Resilience',
      eventSummary:
        'Adopting structural brick-and-hydrant zoning audits prevents catastrophic urban losses across Aurion districts.',
      category: 'diplomacy',
      resourceDelta: { treasury: -8, energy: 6 },
      metricDelta: { stability: 7, economy: 5 },
    },
  },
  {
    id: 'tl_opticks_1730',
    title: 'Opticks: Or, A Treatise of the Reflections, Refractions, Inflections & Colours of Light',
    publisher: 'Royal Society of London (William Innys, 4th Ed.)',
    sourceDate: '1730 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain (Gutenberg / Royal Society)',
    provenance: 'verified',
    category: 'Science & Technology',
    archiveReference: 'Royal Society Archive · Newton Quarto IV (1730)',
    eraLabel: '1704–1730 CE · London',
    summary:
      'Sir Isaac Newton experimental proofs of prism dispersion, refrangibility of white light, and optical query method built atop centuries of Mediterranean and Moorish optical inquiry (Ibn al-Haytham).',
    claims: [
      {
        claimId: 'op_1',
        statement: 'White sunlight decomposes into differentially refrangible spectral rays through flint glass prisms.',
        status: 'documented',
        sourceExcerpt: 'Opticks Book I, Part I, Proposition II.',
      },
    ],
    sovereignBridge: {
      eventId: 'tl_evt_optical_metrology',
      eventTitle: 'TruthLayer Precedent: Spectral Metrology & Solar Yield',
      eventSummary:
        'Optical refraction calibration from historical treatises boosts Aethelgard solar concentrator efficiency.',
      category: 'science',
      resourceDelta: { energy: 14 },
      metricDelta: { technology: 9 },
    },
  },
  {
    id: 'tl_adams_bridge_geo',
    title: "Palk Strait Bathymetric Core Survey (Adam's Bridge / Rama Setu)",
    publisher: 'Geological Survey of India & Marine Stratigraphy Archive',
    sourceDate: '2003–2023 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Academic Survey Summary',
    provenance: 'contested',
    category: 'Migration',
    archiveReference: 'GSI Marine Coastal Survey · Palk Strait 48km',
    eraLabel: 'Holocene (~7000 BP) – 1480 CE · South Asia',
    summary:
      'Cores confirm calcareous sandstone and coral tombolo shoals exposed during lower Holocene sea levels, intersecting with maritime migration memory and 1480 CE temple cyclone chronicles.',
    claims: [
      {
        claimId: 'ab_1',
        statement: 'Natural Holocene tombolo reefs formed a shallow intermittent land-sea corridor until a 1480 CE cyclone.',
        status: 'documented',
        sourceExcerpt: 'Rameswaram temple chronicle & marine sediment radiocarbon cores.',
      },
      {
        claimId: 'ab_2',
        statement: 'The shoals were engineered by prehistoric giant armies.',
        status: 'symbolic',
        sourceExcerpt: 'Epic literary tradition in Ramayana narratives; unconfirmed physically.',
      },
    ],
  },
  {
    id: 'tl_mayan_codex_art',
    title: 'Dresden Codex Venus Ephemeris & Maya Stelae Iconography',
    publisher: 'Saxon State and University Library Dresden (SLUB)',
    sourceDate: 'c. 1200–1250 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain Digitized Manuscript',
    provenance: 'verified',
    category: 'Art & Symbolism',
    archiveReference: 'SLUB Dresden · Mscr.Dresd.R.310',
    eraLabel: 'Postclassic Maya · Mesoamerica',
    summary:
      'Bark-paper hieroglyphic codex tracking the 584-day Venus synodic cycle, solar eclipses, and cosmological art symbolism using base-20 positional notation.',
    claims: [
      {
        claimId: 'mc_1',
        statement: 'Maya astronomer-scribes tracked Venus synodic cycles to within minutes over centuries.',
        status: 'documented',
        sourceExcerpt: 'Dresden Codex pages 24 and 46–50 astronomical tables.',
      },
    ],
  },
  {
    id: 'tl_tartaria_fictionalized',
    title: 'Lost Tartarian Empire & Mud-Flood Metropolis Claims',
    publisher: 'Unverified Online Speculative Threads',
    sourceDate: '2016–2025 CE (Modern Internet Lore)',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Unverified Secondary Commentary',
    provenance: 'fictionalized',
    category: 'Architecture',
    archiveReference: 'None · Contradicted by LOC Blueprints & Sanborn Maps',
    eraLabel: '19th c. Claims · Unverified',
    summary:
      'Modern narrative claiming 1893 exposition pavilions and civic capitols were salvaged remnants of a erased global civilization. Contradicted by structural iron contracts, staff-plaster bills, and construction photographs.',
    claims: [
      {
        claimId: 'tf_1',
        statement: 'The 1893 White City buildings were ancient permanent stone monuments.',
        status: 'unsupported',
        sourceExcerpt: 'Directly refuted by Burnham & Root structural iron contracts and 1894 demolition salvage auctions.',
      },
    ],
  },
  {
    id: 'tl_ingolstadt_post1790_unknown',
    title: 'Alleged Post-1790 Continental Illuminati Correspondence',
    publisher: 'Fragmentary Pamphlet Reprints (Barruel / Robison Debates)',
    sourceDate: '1797–1802 CE',
    retrievedAt: '2026-11-15T00:00:00Z',
    license: 'Public Domain Polemical Literature',
    provenance: 'unknown',
    category: 'Secret Societies',
    archiveReference: 'Disputed Secondary Polemics · Missing Primary Provenance',
    eraLabel: '1790–1802 CE · Europe',
    summary:
      'Late 18th-century polemics asserting suppressed Bavarian cells directed European revolutions. Lacks corroborated primary membership rosters post-1787.',
    claims: [
      {
        claimId: 'iu_1',
        statement: 'Organized Bavarian Illuminati lodges operated continuously after 1790.',
        status: 'disputed',
        sourceExcerpt: 'Insufficient primary correspondence beyond rhetorical scare literature.',
      },
    ],
  },
]);

export function getTruthLayerRecordById(recordId: string): TruthLayerRecord | undefined {
  return TRUTHLAYER_RECORDS.find((r) => r.id === recordId);
}

export function isTruthLayerBridgeEligible(record: TruthLayerRecord): boolean {
  return Boolean(record.sovereignBridge) && (record.provenance === 'verified' || record.provenance === 'contested');
}

export function getTruthLayerShortHash(record: TruthLayerRecord): string {
  return fnv1aHex(canonicalStringify(record));
}

export async function verifyTruthLayerIntegrity(): Promise<TruthLayerVerificationResult[]> {
  const results = await Promise.all(
    TRUTHLAYER_RECORDS.map(async (record) => {
      const canonical = canonicalStringify(record);
      const sha256 = await sha256Hex(canonical);
      return {
        id: record.id,
        sha256,
        shortHash: fnv1aHex(canonical),
        provenance: record.provenance,
        eligibleForCampaignBridge: isTruthLayerBridgeEligible(record),
      };
    })
  );
  return results;
}

export function getCompiledBridgeEvents(): Array<{
  recordId: string;
  title: string;
  provenance: TruthLayerRecord['provenance'];
  archiveReference: string;
  shortHash: string;
  modifier: NonNullable<TruthLayerRecord['sovereignBridge']>;
}> {
  return TRUTHLAYER_RECORDS.filter(
    (r): r is TruthLayerRecord & { sovereignBridge: NonNullable<TruthLayerRecord['sovereignBridge']> } =>
      isTruthLayerBridgeEligible(r)
  ).map((r) => ({
    recordId: r.id,
    title: r.title,
    provenance: r.provenance,
    archiveReference: r.archiveReference,
    shortHash: getTruthLayerShortHash(r),
    modifier: r.sovereignBridge,
  }));
}
