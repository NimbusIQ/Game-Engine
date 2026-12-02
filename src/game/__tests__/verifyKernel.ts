import assert from 'node:assert/strict';
import {
  createInitialState,
  dispatchCommand,
  getEligibleActionIds,
  replayAndVerifyCampaign,
} from '../engine';
import { validateAndFilterDecision } from '../../../server/advisor';
import { verifyTruthLayerIntegrity, getCompiledBridgeEvents } from '../../truthLayer/registry';

async function runTests() {
  // 1. Reproducible 3-year campaign starting with Aqua Grid
  let stateA = createInitialState(4242);
  assert.equal(stateA.year, 1);
  assert.equal(stateA.directivesUsedThisYear, 0);
  assert.ok(getEligibleActionIds(stateA).includes('aqua_grid'));

  stateA = dispatchCommand(stateA, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'aqua_grid' });
  assert.equal(stateA.directivesUsedThisYear, 1);
  assert.ok(stateA.completedOneTimeProjects.includes('aqua_grid'));
  assert.ok(!getEligibleActionIds(stateA).includes('aqua_grid'), 'One-time Aqua Grid must lock after completion');

  stateA = dispatchCommand(stateA, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'civic_charter' });
  stateA = dispatchCommand(stateA, { type: 'ADVANCE_YEAR' });
  assert.equal(stateA.year, 2);
  assert.ok(stateA.activeEvent !== null, 'Year 2 must resolve a deterministic event');
  assert.notEqual(stateA.valkar.lastMoveId, 'initial_posture', 'Valkar must execute a seeded move');

  stateA = dispatchCommand(stateA, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'enclave_treaty' });
  stateA = dispatchCommand(stateA, { type: 'ADVANCE_YEAR' });
  assert.equal(stateA.year, 3);

  // 2. Replay from Year 1 with recorded commandHistory and verify SHA-256 checkpoints match identically
  const replay1 = await replayAndVerifyCampaign(stateA.seed, stateA.commandHistory);
  const replay2 = await replayAndVerifyCampaign(
    stateA.seed,
    stateA.commandHistory,
    replay1.checkpoints
  );

  assert.equal(replay1.finalState.stateChecksum, stateA.stateChecksum);
  assert.equal(replay2.allMatched, true);
  assert.equal(replay2.mismatchedYears.length, 0);
  assert.equal(replay1.finalState.rngCursor, stateA.rngCursor);

  // 3. Different seed diverges deterministically
  const otherSeed = dispatchCommand(createInitialState(1893), { type: 'ADVANCE_YEAR' });
  const baseSeedAdvance = dispatchCommand(createInitialState(4242), { type: 'ADVANCE_YEAR' });
  assert.notEqual(otherSeed.stateChecksum, baseSeedAdvance.stateChecksum);

  // 4. Enforce 3 directives/year quota
  let quotaState = createInitialState(4242);
  quotaState = dispatchCommand(quotaState, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'aqua_grid' });
  quotaState = dispatchCommand(quotaState, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'civic_charter' });
  quotaState = dispatchCommand(quotaState, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'enclave_treaty' });
  assert.equal(getEligibleActionIds(quotaState).length, 0, 'Zero actions eligible after 3 directives');

  // 5. Server advisor allowlist validation strips invented/locked IDs
  const eligible = getEligibleActionIds(stateA);
  const filtered = validateAndFilterDecision(
    {
      summary: 'Test advice',
      primaryActionId: 'aqua_grid', // already built -> MUST be rejected
      recommendedActionIds: ['aqua_grid', 'invented_superweapon', eligible[0]],
      reasoning: 'Test',
      expectedOutcome: 'Test',
      resourceRisks: ['Water strain'],
      truthLayerContext: 'Verified',
      confidence: 88,
    },
    eligible
  );
  assert.equal(filtered.allowlistValidated, false);
  assert.deepEqual(filtered.advice.recommendedActionIds, [eligible[0]]);
  assert.deepEqual(filtered.advice.rejectedActionIds, ['aqua_grid', 'invented_superweapon']);
  assert.equal(filtered.primaryActionId, eligible[0]);

  // 6. TruthLayer SHA-256 integrity & bridge compiler verification
  const tlResults = await verifyTruthLayerIntegrity();
  assert.ok(tlResults.length >= 10);
  assert.ok(tlResults.every((r) => r.sha256.length === 64));
  const compiledBridge = getCompiledBridgeEvents();
  assert.ok(compiledBridge.length >= 4);

  console.log(
    `ALL KERNEL & TRUTHLAYER CHECKS PASSED (checkpoints=${replay2.checkpoints.length}, sha256=${replay2.checkpoints.at(-1)?.sha256.slice(0, 16)}...)`
  );
}

runTests().catch((err) => {
  console.error('Kernel verification failed:', err);
  process.exit(1);
});
