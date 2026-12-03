import assert from 'node:assert/strict';
import {
  createInitialState,
  dispatchCommand,
  getEligibleActionIds,
  replayAndVerifyCampaign,
  rewindCampaignToYear,
} from '../engine';
import { validateAndFilterDecision } from '../../../server/advisor';
import { verifyTruthLayerIntegrity, getCompiledBridgeEvents } from '../../truthLayer/registry';

async function runTests() {
  // 1. Reproducible 3-year campaign starting with Aqua Grid
  let stateA = createInitialState(4242);
  assert.equal(stateA.year, 1);
  assert.equal(stateA.scenarioId, 'standard');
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
  const year2Checksum = stateA.stateChecksum;

  stateA = dispatchCommand(stateA, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'enclave_treaty' });
  stateA = dispatchCommand(stateA, { type: 'ADVANCE_YEAR' });
  assert.equal(stateA.year, 3);

  // 2. TrustLayer Bridge Gate: allow verified primary precedent, reject fictionalized/unknown
  const beforeGateChecksum = stateA.stateChecksum;
  const afterRejectedFictional = dispatchCommand(stateA, {
    type: 'APPLY_TRUTHLAYER_PRECEDENT',
    recordId: 'tl_tartaria_fictionalized',
  });
  assert.equal(afterRejectedFictional.stateChecksum, beforeGateChecksum, 'Fictionalized record must be blocked');
  assert.equal(afterRejectedFictional.appliedTruthLayerIds.length, 0);

  const afterRejectedUnknown = dispatchCommand(afterRejectedFictional, {
    type: 'APPLY_TRUTHLAYER_PRECEDENT',
    recordId: 'tl_ingolstadt_post1790_unknown',
  });
  assert.equal(afterRejectedUnknown.stateChecksum, beforeGateChecksum, 'Unknown record must be blocked');

  stateA = dispatchCommand(stateA, {
    type: 'APPLY_TRUTHLAYER_PRECEDENT',
    recordId: 'tl_chaco_dendro_850',
  });
  assert.ok(stateA.appliedTruthLayerIds.includes('tl_chaco_dendro_850'), 'Verified record must apply');
  assert.notEqual(stateA.stateChecksum, beforeGateChecksum);

  // 3. Replay from Year 1 with recorded commandHistory and verify SHA-256 checkpoints match identically
  const replay1 = await replayAndVerifyCampaign(stateA.seed, stateA.commandHistory, undefined, stateA.scenarioId);
  const replay2 = await replayAndVerifyCampaign(
    stateA.seed,
    stateA.commandHistory,
    replay1.checkpoints,
    stateA.scenarioId
  );

  assert.equal(replay1.finalState.stateChecksum, stateA.stateChecksum);
  assert.equal(replay2.allMatched, true);
  assert.equal(replay2.mismatchedYears.length, 0);
  assert.equal(replay1.finalState.rngCursor, stateA.rngCursor);

  // 4. Deterministic Rewind to Year 3 restores exact start-of-Year-3 state before Year 3 precedent commands
  const rewoundYear3 = await rewindCampaignToYear(stateA.seed, stateA.scenarioId, stateA.commandHistory, 3);
  assert.equal(rewoundYear3.year, 3);
  assert.ok(rewoundYear3.completedOneTimeProjects.includes('aqua_grid'));
  assert.ok(!rewoundYear3.appliedTruthLayerIds.includes('tl_chaco_dendro_850'));
  assert.ok(year2Checksum.length > 0);

  // 5. Scenario Presets diverge deterministically from Standard Mandate
  const aridState = createInitialState(4242, 'arid_crisis');
  const stdState = createInitialState(4242, 'standard');
  assert.ok(aridState.resources.water < stdState.resources.water, 'Arid crisis must start with tighter water');
  assert.notEqual(aridState.stateChecksum, stdState.stateChecksum);

  // 6. Different seed diverges deterministically
  const otherSeed = dispatchCommand(createInitialState(1893), { type: 'ADVANCE_YEAR' });
  const baseSeedAdvance = dispatchCommand(createInitialState(4242), { type: 'ADVANCE_YEAR' });
  assert.notEqual(otherSeed.stateChecksum, baseSeedAdvance.stateChecksum);

  // 7. Enforce 3 directives/year quota
  let quotaState = createInitialState(4242);
  quotaState = dispatchCommand(quotaState, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'aqua_grid' });
  quotaState = dispatchCommand(quotaState, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'civic_charter' });
  quotaState = dispatchCommand(quotaState, { type: 'AUTHORIZE_DIRECTIVE', actionId: 'enclave_treaty' });
  assert.equal(getEligibleActionIds(quotaState).length, 0, 'Zero actions eligible after 3 directives');

  // 8. Server advisor allowlist validation strips invented/locked IDs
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

  // 9. TruthLayer SHA-256 integrity & bridge compiler verification
  const tlResults = await verifyTruthLayerIntegrity();
  assert.ok(tlResults.length >= 12);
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
