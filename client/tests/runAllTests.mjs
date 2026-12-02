/**
 * Test Runner for Client Modular Test Suites
 * Path: client/tests/runAllTests.mjs
 */

import { runModelManagerTests } from './editor/modelManager.test.mjs';
import { runConnectionControlTests } from './editor/connectionControl.test.mjs';
import { runWorkspaceBundlerTests } from './editor/workspaceBundler.test.mjs';
import { runRedirectGuardTests } from './auth/redirectGuard.test.mjs';

async function main() {
  console.log('====================================================');
  console.log('  Sync-Craft Client: Running Modular Test Suites');
  console.log('====================================================\n');

  try {
    await runModelManagerTests();
    await runConnectionControlTests();
    await runWorkspaceBundlerTests();
    await runRedirectGuardTests();

    console.log('====================================================');
    console.log('  ALL CLIENT MODULAR TESTS PASSED STRICTLY (4/4 suites)');
    console.log('====================================================');
    process.exit(0);
  } catch (err) {
    console.error('\n❌ TEST RUNNER FAILED:');
    console.error(err);
    process.exit(1);
  }
}

main();
