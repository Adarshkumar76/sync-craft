import { runRoomManagerTests } from './collaboration/roomManager.test.js';
import { runCrdtSyncTests } from './collaboration/crdtSync.test.js';
import { runAwarenessTests } from './collaboration/awareness.test.js';

console.log(`=======================================================`);
console.log(`Sync-Craft Modular Test Suite Runner`);
console.log(`Strict Feature-Based Testing`);
console.log(`=======================================================\n`);

const suites = [
  { name: 'RoomManager Suite', fn: runRoomManagerTests },
  { name: 'CRDT Sync Suite', fn: runCrdtSyncTests },
  { name: 'Awareness Suite', fn: runAwarenessTests }
];

let totalPassed = 0;
let totalFailed = 0;

for (const suite of suites) {
  try {
    await suite.fn();
    totalPassed++;
  } catch (err) {
    console.error(`\x1b[31m✖ Suite Failed: ${suite.name}\x1b[0m`);
    console.error(err);
    totalFailed++;
  }
}

console.log(`=======================================================`);
console.log(`Test Execution Summary:`);
console.log(`Suites Passed: ${totalPassed} / ${suites.length}`);
console.log(`Suites Failed: ${totalFailed} / ${suites.length}`);
console.log(`=======================================================`);

if (totalFailed > 0) {
  process.exit(1);
} else {
  console.log(`\x1b[32m✔ ALL MODULAR TESTS PASSED WITH STRICT INTEGRITY!\x1b[0m\n`);
  process.exit(0);
}

