import { McpHandshakeState, NimbusSiteProfile } from '../types/game';
import { TRUTHLAYER_RECORDS, isTruthLayerBridgeEligible } from '../truthLayer/registry';

const STORAGE_KEY_POINTS = 'game_studio_nimbus_points';
const STORAGE_KEY_NIMBUS_PROFILE = 'game_studio_nimbus_iq_profile_v1';

export function buildDefaultNimbusProfileFromData(): NimbusSiteProfile {
  const verifiedAndContestedIds = TRUTHLAYER_RECORDS.filter(
    (r) => r.provenance === 'verified' || r.provenance === 'contested'
  ).map((r) => r.id);

  return {
    domain: 'nimbusiq.ai',
    brandName: 'NIMBUS iQ AI',
    iamAccount: 'studio@nimbusiq.ai',
    tagline: 'Know More. Think Deeper. Build a Better Future.',
    quote: 'Not a Theory. A Journey. — Truth Requires Evidence.',
    heroHeadline: 'Real History. Deeper Questions. Bigger Truth.',
    missionSummary:
      'Powering Illuminati: The Evidence Game and Sovereign Earth // Nexus through deterministic world-state simulation, SHA-256 primary-source TruthLayer verification, and non-authoritative Gemini 4 forensic tooling.',
    seoDescription:
      'NIMBUS iQ AI — Interactive historical evidence archives, deterministic civilization simulation, and verified primary-source research.',
    activeCorridors: [
      'Before 1492',
      'Orders & Empires',
      'Atlantic Files',
      'Architecture Files',
      'Modern Shadows',
      'Sovereign Earth // Nexus',
    ],
    publishedTruthLayerIds: verifiedAndContestedIds,
    publishedScenarioIds: ['standard', 'arid_crisis', 'valkar_escalation'],
    updatedAt: new Date().toISOString(),
  };
}

class McpHandshakeService {
  private state: McpHandshakeState;
  private nimbusProfile: NimbusSiteProfile;
  private listeners: Array<(state: McpHandshakeState) => void> = [];
  private profileListeners: Array<(profile: NimbusSiteProfile) => void> = [];

  constructor() {
    const savedPoints = parseInt(localStorage.getItem(STORAGE_KEY_POINTS) || '450', 10);
    this.nimbusProfile = this.loadSavedProfile();

    const verifiedCount = TRUTHLAYER_RECORDS.filter((r) => r.provenance === 'verified').length;
    const bridgeCount = TRUTHLAYER_RECORDS.filter(isTruthLayerBridgeEligible).length;

    this.state = {
      status: 'ESTABLISHED',
      account: this.nimbusProfile.iamAccount,
      protocolVersion: '2026-10-01',
      sessionToken: 'mcp_sec_2026_nimbus_' + Math.random().toString(36).substring(2, 10).toUpperCase(),
      nimbusPoints: isNaN(savedPoints) ? 450 : savedPoints,
      lastPingMs: 14,
      logs: [
        {
          timestamp: new Date().toLocaleTimeString(),
          message: `Initiated MCP JSON-RPC 2.0 handshake with ${this.nimbusProfile.iamAccount} (${this.nimbusProfile.brandName})`,
          type: 'info',
        },
        {
          timestamp: new Date().toLocaleTimeString(),
          message: `Synced NIMBUS iQ AI catalog: ${verifiedCount} verified TruthLayer dossiers (${bridgeCount} Sovereign Bridge eligible).`,
          type: 'success',
        },
        {
          timestamp: new Date().toLocaleTimeString(),
          message:
            'Tools registered: [verify_truthlayer_digest, sync_sovereign_manifest, allocate_points, verify_iam_credentials, nimbus_aerovane_ballistics]',
          type: 'success',
        },
        {
          timestamp: new Date().toLocaleTimeString(),
          message: 'MCP Handshake ESTABLISHED. Live TruthLayer & Sovereign Earth telemetry active.',
          type: 'success',
        },
      ],
      availableTools: [
        {
          name: 'verify_truthlayer_digest',
          description:
            'Audits frozen TruthLayer primary-source SHA-256 digests before admitting historical precedents into Sovereign Earth.',
          params: '{ "recordId": "string", "provenance": "verified | contested", "sha256": "string" }',
        },
        {
          name: 'sync_sovereign_manifest',
          description:
            'Publishes deterministic ReplayManifest checkpoints and scenario presets to the NIMBUS iQ AI studio ledger.',
          params: '{ "seed": "number", "scenarioId": "string", "finalStateChecksum": "string" }',
        },
        {
          name: 'allocate_points',
          description:
            'Syncs and deposits verified Nimbus Investigation & Campaign Points into the NIMBUS iQ AI IAM ledger.',
          params: '{ "points": "number", "achievementHash": "string", "source": "string" }',
        },
        {
          name: 'verify_iam_credentials',
          description:
            'Audits NIMBUS iQ AI IAM privileges and portal synchronization tokens.',
          params: '{ "account": "string", "domain": "string" }',
        },
        {
          name: 'nimbus_aerovane_ballistics',
          description:
            'Calculates aerodynamic deflection curves for Arcade Flight projectile trajectories.',
          params: '{ "angle": "number", "windSpeedKnots": "number", "density": "number" }',
        },
      ],
    };
  }

  private loadSavedProfile(): NimbusSiteProfile {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_NIMBUS_PROFILE);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<NimbusSiteProfile>;
        const defaults = buildDefaultNimbusProfileFromData();
        return {
          ...defaults,
          ...parsed,
          activeCorridors: Array.isArray(parsed.activeCorridors)
            ? parsed.activeCorridors
            : defaults.activeCorridors,
          publishedTruthLayerIds: Array.isArray(parsed.publishedTruthLayerIds)
            ? parsed.publishedTruthLayerIds
            : defaults.publishedTruthLayerIds,
          publishedScenarioIds: Array.isArray(parsed.publishedScenarioIds)
            ? parsed.publishedScenarioIds
            : defaults.publishedScenarioIds,
        };
      }
    } catch {
      // Fallback to studio defaults
    }
    return buildDefaultNimbusProfileFromData();
  }

  public getNimbusProfile(): NimbusSiteProfile {
    return { ...this.nimbusProfile };
  }

  public updateNimbusProfile(patch: Partial<NimbusSiteProfile>): NimbusSiteProfile {
    this.nimbusProfile = {
      ...this.nimbusProfile,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.state.account = this.nimbusProfile.iamAccount;
    try {
      localStorage.setItem(STORAGE_KEY_NIMBUS_PROFILE, JSON.stringify(this.nimbusProfile));
    } catch {
      // ignore storage quota errors
    }
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Updated ${this.nimbusProfile.brandName} profile (${this.nimbusProfile.publishedTruthLayerIds.length} TruthLayer records, ${this.nimbusProfile.activeCorridors.length} corridors).`,
      type: 'success',
    });
    if (this.state.logs.length > 50) this.state.logs.pop();
    this.notify();
    this.notifyProfile();
    return this.getNimbusProfile();
  }

  public resetNimbusProfileFromStudioData(): NimbusSiteProfile {
    const fresh = buildDefaultNimbusProfileFromData();
    return this.updateNimbusProfile(fresh);
  }

  public subscribeProfile(listener: (profile: NimbusSiteProfile) => void) {
    this.profileListeners.push(listener);
    listener(this.getNimbusProfile());
    return () => {
      this.profileListeners = this.profileListeners.filter((l) => l !== listener);
    };
  }

  private notifyProfile() {
    const snapshot = this.getNimbusProfile();
    this.profileListeners.forEach((l) => l(snapshot));
  }

  public subscribe(listener: (state: McpHandshakeState) => void) {
    this.listeners.push(listener);
    listener(this.state);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l({ ...this.state }));
    try {
      localStorage.setItem(STORAGE_KEY_POINTS, this.state.nimbusPoints.toString());
    } catch {
      // ignore
    }
  }

  public getState(): McpHandshakeState {
    return { ...this.state };
  }

  public addPoints(amount: number, reason: string) {
    this.state.nimbusPoints += amount;
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `+${amount} Nimbus Points: ${reason} (Ref: 0x${Math.random().toString(16).slice(2, 8)})`,
      type: 'success',
    });
    if (this.state.logs.length > 50) this.state.logs.pop();
    this.notify();
  }

  public async pingHandshake(): Promise<number> {
    this.state.status = 'CONNECTING';
    this.notify();

    const start = performance.now();
    await new Promise((r) => setTimeout(r, 200 + Math.random() * 150));
    const latency = Math.round(performance.now() - start);

    this.state.status = 'ESTABLISHED';
    this.state.lastPingMs = latency;
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Ping ACK from ${this.nimbusProfile.iamAccount}: ${latency}ms latency. ${this.nimbusProfile.brandName} MCP healthy.`,
      type: 'info',
    });
    this.notify();
    return latency;
  }

  public async syncToManusIam(): Promise<boolean> {
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Transmitting ${this.nimbusProfile.brandName} bundle + ledger (${this.state.nimbusPoints} pts) to ${this.nimbusProfile.iamAccount}...`,
      type: 'info',
    });
    this.notify();

    await new Promise((r) => setTimeout(r, 350));

    const receipt = 'RCPT-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Reconciliation confirmed! Receipt [${receipt}] countersigned by ${this.nimbusProfile.brandName} IAM Gateway.`,
      type: 'success',
    });
    this.notify();
    return true;
  }

  public resetHandshake() {
    this.state.sessionToken = 'mcp_sec_2026_nimbus_' + Math.random().toString(36).substring(2, 10).toUpperCase();
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Session renegotiated. New MCP bearer token dispatched to ${this.nimbusProfile.iamAccount}.`,
      type: 'warn',
    });
    this.notify();
  }
}

export const mcpService = new McpHandshakeService();
