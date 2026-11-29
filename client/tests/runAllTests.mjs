/**
 * Test Runner for Client Modular Test Suites
 * Path: client/tests/runAllTests.mjs
 */

import { runModelManagerTests } from './editor/modelManager.test.mjs';
import { runConnectionControlTests } from './editor/connectionControl.test.mjs';
import { runRedirectGuardTests } from './auth/redirectGuard.test.mjs';

async function main() {
  console.log('====================================================');
  console.log('  Sync-Craft Client: Running Modular Test Suites');
  console.log('====================================================\n');

  try {
    await runModelManagerTests();
    await runConnectionControlTests();
    await runRedirectGuardTests();

    console.log('====================================================');
    console.log('  ALL CLIENT MODULAR TESTS PASSED STRICTLY (3/3 suites)');
    console.log('====================================================');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ TEST RUNNER FAILED:');
    console.error(err);
    process.exit(1);
  }
}

main();
