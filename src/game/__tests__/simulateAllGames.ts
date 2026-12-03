import assert from 'node:assert/strict';
import { runAllGameSimulations } from '../../services/gameSimulatorService';
import { createInitialState, dispatchCommand, replayAndVerifyCampaign } from '../engine';
import { replayAndVerifyLastHuman } from '../lastHuman/engine';
import { verifyTruthLayerIntegrity } from '../../truthLayer/registry';

async function main() {
  const suite = runAllGameSimulations(4242);

  for (const rep of suite.reports) {
    console.log(
      `[${rep.passed ? 'PASS' : 'FAIL'}] ${rep.title} (${rep.checks.filter((c) => c.passed).length}/${rep.checks.length} checks, ${rep.durationMs}ms)`
    );
    for (const chk of rep.checks) {
      if (!chk.passed) {
        console.error(`  FAILED CHECK: ${chk.name} -> ${chk.detail}`);
      }
    }
    assert.equal(rep.passed, true, `Game simulation failed for ${rep.title}`);
  }

  // Also verify async SHA-256 Sovereign Earth checkpoint consistency + TruthLayer hashing
  let state = createInitialState(4242, 'standard');
  state = dispatchCommand(state, { type: 'APPLY_TRUTHLAYER_PRECEDENT', recordId: 'tl_chicago_1893_fair' });
  state = dispatchCommand(state, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'aqua_grid' });
  state = dispatchCommand(state, { type: 'ADVANCE_YEAR' });
  const replay = await replayAndVerifyCampaign(state.seed, state.commandHistory, undefined, state.scenarioId);
  assert.equal(replay.finalState.stateChecksum, state.stateChecksum);
  assert.equal(replay.allMatched, true);

  const lhReplay = await replayAndVerifyLastHuman(4242, 'standard', 'archivist', [
    { type: 'move', targetSite: 'relay_ridge' },
    { type: 'terminal_action', step: 'inspect' },
    { type: 'terminal_action', step: 'trace' },
    { type: 'terminal_action', step: 'reconstruct' },
    { type: 'terminal_action', step: 'sandbox' },
    { type: 'terminal_action', step: 'restore' },
    { type: 'repair', siteId: 'relay_ridge' },
    { type: 'advance_day' },
  ]);
  assert.equal(lhReplay.checkpointMatches, true);
  assert.equal(lhReplay.finalSha256.length, 64);

  const tlIntegrity = await verifyTruthLayerIntegrity();
  assert.ok(tlIntegrity.every((r) => r.sha256.length === 64));

  console.log(
    `ALL 7 GAME SIMULATIONS & ASYNC SHA-256 CHECKS PASSED (${suite.passedChecks}/${suite.totalChecks} invariants verified).`
  );
}

main().catch((err) => {
  console.error('Multi-game simulation suite failed:', err);
  process.exit(1);
});
