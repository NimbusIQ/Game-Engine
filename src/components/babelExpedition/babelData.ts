import {
  CrewMember,
  AstPuzzleScenario,
  SemiticPuzzleScenario,
  ExpeditionWaypoint,
} from './types';

export const INITIAL_CREW: CrewMember[] = [
  {
    id: 'c1',
    name: 'Dr. Mira Kassis',
    role: 'Epigrapher',
    stamina: 92,
    maxStamina: 100,
    specialty: 'Semitic Triliteral Roots & Dead Scripts',
    status: 'Active',
  },
  {
    id: 'c2',
    name: 'Kaelen Voss',
    role: 'SIGINT Operative',
    stamina: 88,
    maxStamina: 100,
    specialty: 'RF Transponder Spoofing & Gorge Recon',
    status: 'Active',
  },
  {
    id: 'c3',
    name: 'Nadia Okafor',
    role: 'Systems Architect',
    stamina: 95,
    maxStamina: 100,
    specialty: 'Tree-LSTM AST Pruning & Zero-Trust Tunnels',
    status: 'Active',
  },
  {
    id: 'c4',
    name: 'Dr. Aris Thorne',
    role: 'Field Naturalist',
    stamina: 85,
    maxStamina: 100,
    specialty: 'Megalithic Geomorphology & Lore Cross-Checks',
    status: 'Active',
  },
];

export const EXPEDITION_WAYPOINTS: ExpeditionWaypoint[] = [
  {
    id: 'darial_gorge',
    name: 'The Darial Gorge Checkpoint',
    region: 'Caucasus Frontier · 42.74°N 44.62°E',
    coordinates: '42.74°N, 44.62°E',
    summary:
      'Granite canyon walls funnel your Mobile SIGINT Rig toward an automated Syntax Syndicate optical barrier. Thermal scanners sweep the ridge every 40 seconds while encrypted Dispersal Alliance beacons ping beneath the bridge.',
    choices: [
      {
        id: 'darial_ast',
        label: 'Prune Checkpoint AST Firewall',
        detail: 'Use Tree-LSTM pruning to sever Syndicate telemetry hooks without triggering border alarms.',
        requiresHack: 'ast',
        effects: {
          fuelDelta: -6,
          hullDelta: 0,
          stealthDelta: 12,
          syndicateDelta: -10,
          dispersalDelta: 18,
          milesDelta: 240,
        },
        outcomeText:
          'Syndicate optical barriers accept your pruned parse packet as a routine maintenance convoy and raise the steel bollard cleanly.',
      },
      {
        id: 'darial_ridge',
        label: 'High-Ridge Night Bypass',
        detail: 'Cut headlights and haul the SIGINT rig across the frozen scree trail above the gorge.',
        effects: {
          fuelDelta: -18,
          hullDelta: -14,
          stealthDelta: 6,
          syndicateDelta: 4,
          dispersalDelta: 8,
          milesDelta: 240,
        },
        outcomeText:
          'Suspension struts groan under icy granite boulders, but you clear the canyon undetected as dawn breaks.',
      },
      {
        id: 'darial_semitic',
        label: 'Broadcast Dispersal Root Handshake',
        detail: 'Decode the bridge beacon using Semitic Root Matrix syntax to summon canyon guides.',
        requiresHack: 'semitic',
        effects: {
          fuelDelta: -4,
          hullDelta: 0,
          stealthDelta: 15,
          syndicateDelta: -5,
          dispersalDelta: 25,
          milesDelta: 240,
        },
        outcomeText:
          'A hidden rockfall sluice opens into a pre-modern stone tunnel beneath the river, bypassing the Syndicate garrison entirely.',
      },
    ],
  },
  {
    id: 'dogon_cliffs',
    name: 'Dogon Bandiagara Cliffs',
    region: 'Mali Escarpment · 14.43°N 3.31°W',
    coordinates: '14.43°N, 3.31°W',
    summary:
      'Sandstone cliff dwellings align with Sirius ephemeris markers. A Syntax Syndicate repeater drone orbits the plateau trying to jam astronomical archive uploads.',
    choices: [
      {
        id: 'dogon_ast',
        label: 'Sever Drone Syntax Parser',
        detail: 'Run AST Pruning on the orbital repeater payload to blind its triangulation.',
        requiresHack: 'ast',
        effects: {
          fuelDelta: -8,
          hullDelta: 0,
          stealthDelta: 10,
          syndicateDelta: -12,
          dispersalDelta: 20,
          milesDelta: 310,
        },
        outcomeText:
          'The repeater drone enters an infinite parse loop and drifts harmlessly north over the Sahel.',
      },
      {
        id: 'dogon_calibrate',
        label: 'Manual Optical Calibration',
        detail: 'Use Epigrapher & Naturalist field surveying tools to log Sirius alignment archives offline.',
        effects: {
          fuelDelta: -12,
          hullDelta: -5,
          stealthDelta: 4,
          syndicateDelta: 8,
          dispersalDelta: 12,
          milesDelta: 310,
        },
        outcomeText:
          'Manual star-tables match the subterranean cliff vault coordinates with zero RF emissions.',
      },
    ],
  },
  {
    id: 'urals_tartaria',
    name: 'Urals Rail Depots',
    region: 'Eurasian Divide · 56.83°N 60.60°E',
    coordinates: '56.83°N, 60.60°E',
    summary:
      'Snow-bound neoclassical rail sheds house unmarked archival steel vaults dating prior to the 1917 telemetry reset. Syndicate freight locomotives patrol the switches.',
    choices: [
      {
        id: 'urals_semitic',
        label: 'Decrypt Vault Manifest Cipher',
        detail: 'Apply triliteral VSO/SVO transformation to unlock the rail depot manifest terminal.',
        requiresHack: 'semitic',
        effects: {
          fuelDelta: 10,
          hullDelta: 5,
          stealthDelta: 10,
          syndicateDelta: -8,
          dispersalDelta: 24,
          milesDelta: 290,
        },
        outcomeText:
          'Unlocked reserve diesel drums and recovered early masonry survey plates stamped with double-headed eagle seals.',
      },
      {
        id: 'urals_sprint',
        label: 'Cut Signals & Sprint Through Fog',
        detail: 'Burn auxiliary battery cells to outrun rail yard spotlights.',
        effects: {
          fuelDelta: -20,
          hullDelta: -10,
          stealthDelta: -6,
          syndicateDelta: 15,
          dispersalDelta: 6,
          milesDelta: 290,
        },
        outcomeText:
          'You clear the Ural pass in freezing sleet, leaving Syndicate rail sensors scrambling in static.',
      },
    ],
  },
  {
    id: 'appalachian_hollows',
    name: 'Appalachian Hollows',
    region: 'Eastern Ridge · 37.78°N 81.18°W',
    coordinates: '37.78°N, 81.18°W',
    summary:
      'Subterranean limestone chambers and Adena stone enclosures echo low-frequency resonance. Your crew prepares the final Dispersal Alliance archive uplink.',
    choices: [
      {
        id: 'appalachian_uplink',
        label: 'Transmit Verified Expedition Ledger',
        detail: 'Commit all decrypted ciphers, AST proofs, and geological field notes to the Dispersal Vault.',
        effects: {
          fuelDelta: -5,
          hullDelta: 0,
          stealthDelta: 15,
          syndicateDelta: -15,
          dispersalDelta: 30,
          milesDelta: 260,
        },
        outcomeText:
          'Transmission confirmed across 14 mirrored nodes. The Babel Conspiracy archive is preserved beyond Syndicate reach.',
      },
    ],
  },
];

export const AST_SCENARIOS: AstPuzzleScenario[] = [
  {
    id: 'ast_darial_gate',
    title: 'Darial Optical Barrier AST',
    targetSystem: 'Syntax Syndicate Gatekeeper v4',
    description:
      'Prune all red Syndicate surveillance hooks from the parse tree within your compute budget without severing valid grammatical nodes.',
    pruneBudget: 3,
    nodes: [
      { id: 'n_root', label: 'CLAUSE_ROOT', token: 'CONVOY_AUTH', kind: 'root', parentId: null, weight: 1.0, x: 50, y: 12 },
      { id: 'n_hdr', label: 'HEADER_SIG', token: 'TRANSIT_ID_42', kind: 'syntax_valid', parentId: 'n_root', weight: 0.9, x: 24, y: 38 },
      { id: 'n_hook1', label: 'TELEMETRY_HOOK', token: 'LOG_CREW_BIO', kind: 'syndicate_hook', parentId: 'n_root', weight: 0.2, x: 76, y: 38 },
      { id: 'n_route', label: 'ROUTE_TOKEN', token: 'CAUCASUS_PASS', kind: 'leaf_data', parentId: 'n_hdr', weight: 0.95, x: 14, y: 72 },
      { id: 'n_hook2', label: 'PARSE_TRAP', token: 'LOCK_BOLLARD', kind: 'syndicate_hook', parentId: 'n_hdr', weight: 0.15, x: 38, y: 72 },
      { id: 'n_hook3', label: 'DRONE_PING', token: 'ALERT_GARRISON', kind: 'syndicate_hook', parentId: 'n_hook1', weight: 0.1, x: 66, y: 72 },
      { id: 'n_pass', label: 'CLEARANCE_OK', token: 'ALLOW_RIG', kind: 'leaf_data', parentId: 'n_root', weight: 0.98, x: 50, y: 52 },
    ],
  },
];

export const SEMITIC_SCENARIOS: SemiticPuzzleScenario[] = [
  {
    id: 'semitic_inscription',
    title: 'Dispersal Bridge Beacon (Shoresh Cipher)',
    interceptCode: 'VY-K-T-B // [VERB]-[SUBJ]-[OBJ] // ARCHIVE_SEAL',
    clue: 'Select the triliteral root meaning "to write / inscribe" (K-T-B), Intensive template (Piel), and classical VSO order.',
    targetRoot: ['K', 'T', 'B'],
    availableConsonants: ['K', 'T', 'B', 'S', 'P', 'R', 'G'],
    targetBinyan: 'Piel (Intensive)',
    targetOrder: 'VSO',
    decodedTranslation: '"He meticulously inscribed the hidden stone covenant beneath the bridge."',
  },
  {
    id: 'semitic_ural_manifest',
    title: 'Ural Depot Ledger Cipher',
    interceptCode: 'M-S-P-R // [SUBJ]-[VERB]-[OBJ] // FREIGHT_VAULT',
    clue: 'Select the triliteral root meaning "to count / recount" (S-P-R), Simple Active template (Paal), and SVO modern register.',
    targetRoot: ['S', 'P', 'R'],
    availableConsonants: ['S', 'P', 'R', 'K', 'T', 'B', 'M'],
    targetBinyan: 'Paal (Simple Active)',
    targetOrder: 'SVO',
    decodedTranslation: '"The archivist cataloged thirty-three sealed masonry crates prior to departure."',
  },
];
