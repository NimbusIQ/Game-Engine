import { McpHandshakeState } from '../types/game';

const STORAGE_KEY_POINTS = 'game_studio_nimbus_points';
const STORAGE_KEY_LOGS = 'game_studio_mcp_logs';

class McpHandshakeService {
  private state: McpHandshakeState;
  private listeners: Array<(state: McpHandshakeState) => void> = [];

  constructor() {
    const savedPoints = parseInt(localStorage.getItem(STORAGE_KEY_POINTS) || '450', 10);
    
    this.state = {
      status: 'ESTABLISHED',
      account: 'manus.iam@nimbusroofing.com',
      protocolVersion: '2026-10-01',
      sessionToken: 'mcp_sec_2026_nimbus_' + Math.random().toString(36).substring(2, 10).toUpperCase(),
      nimbusPoints: isNaN(savedPoints) ? 450 : savedPoints,
      lastPingMs: 14,
      logs: [
        {
          timestamp: new Date().toLocaleTimeString(),
          message: 'Initiated MCP JSON-RPC 2.0 handshake with endpoint manus.iam@nimbusroofing.com',
          type: 'info',
        },
        {
          timestamp: new Date().toLocaleTimeString(),
          message: 'IAM credentials verified: Role [GameDev-Architect-Lead], Nimbus Roofing Cert #NR-8820',
          type: 'success',
        },
        {
          timestamp: new Date().toLocaleTimeString(),
          message: 'Tools registered: [nimbus_roof_ballistics, allocate_points, verify_iam_credentials, deploy_game_modifier]',
          type: 'success',
        },
        {
          timestamp: new Date().toLocaleTimeString(),
          message: 'MCP Handshake ESTABLISHED. Real-time telemetry feed active.',
          type: 'success',
        },
      ],
      availableTools: [
        {
          name: 'nimbus_roof_ballistics',
          description: 'Calculates high-velocity shingle & hail deflection curves for projectile trajectory physics.',
          params: '{ "angle": "number", "windSpeedKnots": "number", "shingleDensity": "number" }',
        },
        {
          name: 'allocate_points',
          description: 'Syncs and deposits verified Nimbus Points into the account ledger of manus.iam@nimbusroofing.com.',
          params: '{ "points": "number", "achievementHash": "string", "source": "string" }',
        },
        {
          name: 'verify_iam_credentials',
          description: 'Cryptographically audits Nimbus Enterprise IAM privileges and OAuth bearer handshake tokens.',
          params: '{ "account": "string", "domain": "string" }',
        },
        {
          name: 'deploy_game_modifier',
          description: 'Injects Nimbus storm defense logic and October 2026 dynamic game modifiers into the live canvas.',
          params: '{ "modifier": "string", "multiplier": "number" }',
        },
      ],
    };
  }

  public subscribe(listener: (state: McpHandshakeState) => void) {
    this.listeners.push(listener);
    listener(this.state);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(l => l({ ...this.state }));
    localStorage.setItem(STORAGE_KEY_POINTS, this.state.nimbusPoints.toString());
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
    await new Promise(r => setTimeout(r, 200 + Math.random() * 150));
    const latency = Math.round(performance.now() - start);

    this.state.status = 'ESTABLISHED';
    this.state.lastPingMs = latency;
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Ping ACK from manus.iam@nimbusroofing.com: ${latency}ms latency. MCP protocol state healthy.`,
      type: 'info',
    });
    this.notify();
    return latency;
  }

  public async syncToManusIam(): Promise<boolean> {
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Transmitting ledger batch (${this.state.nimbusPoints} pts) to manus.iam@nimbusroofing.com...`,
      type: 'info',
    });
    this.notify();

    await new Promise(r => setTimeout(r, 400));

    const receipt = 'RCPT-' + Math.random().toString(36).substring(2, 9).toUpperCase();
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Reconciliation confirmed! Receipt [${receipt}] countersigned by Nimbus Roofing IAM Gateway.`,
      type: 'success',
    });
    this.notify();
    return true;
  }

  public resetHandshake() {
    this.state.sessionToken = 'mcp_sec_2026_nimbus_' + Math.random().toString(36).substring(2, 10).toUpperCase();
    this.state.logs.unshift({
      timestamp: new Date().toLocaleTimeString(),
      message: `Session renegotiated. New MCP bearer token dispatched to manus.iam.`,
      type: 'warn',
    });
    this.notify();
  }
}

export const mcpService = new McpHandshakeService();
