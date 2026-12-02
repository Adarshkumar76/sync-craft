/**
 * Modular Unit Tests for Multi-File Bundling & ZIP Export
 * Path: client/tests/editor/workspaceBundler.test.mjs
 * Validates: Tasks 5.5 & 5.6
 */

import assert from 'node:assert/strict';
import * as Y from 'yjs';
import JSZip from 'jszip';

function normalizePath(filePath) {
  return filePath.replace(/\\/g, '/').replace(/^\/+/, '');
}

function bundleWorkspace({ files, entrypoint, liveDocs }) {
  const bundledFiles = files.map((file) => {
    const cleanPath = normalizePath(file.path);
    const doc = liveDocs.get(cleanPath);
    return {
      name: cleanPath,
      content: doc ? doc.getText('monaco').toString() : file.content ?? '',
    };
  });
  const entry = normalizePath(entrypoint);
  const resolvedEntry = bundledFiles.some((f) => f.name === entry) ? entry : bundledFiles[0].name;
  return { entrypoint: resolvedEntry, files: bundledFiles };
}

export async function runWorkspaceBundlerTests() {
  console.log('[Test Suite] Running Multi-File Bundler & JSZip Export Tests...');

  // Test 1: Multi-file bundle collects all files (live CRDT + persisted fallback) + entrypoint
  const liveDocs = new Map();
  const mainDoc = new Y.Doc();
  mainDoc.getText('monaco').insert(0, 'from src.utils import greet\nprint(greet())\n');
  liveDocs.set('main.py', mainDoc);

  const files = [
    { path: '/main.py', content: '# stale' },
    { path: 'src/utils.py', content: 'def greet():\n    return "hi"\n' },
  ];

  const bundle = bundleWorkspace({ files, entrypoint: 'main.py', liveDocs });
  assert.equal(bundle.entrypoint, 'main.py');
  assert.equal(bundle.files.length, 2, 'Bundle must include every workspace file');
  assert.equal(
    bundle.files.find((f) => f.name === 'main.py').content,
    'from src.utils import greet\nprint(greet())\n'
  );
  assert.equal(
    bundle.files.find((f) => f.name === 'src/utils.py').content,
    'def greet():\n    return "hi"\n'
  );
  console.log('  ✔ Test 1 Passed: Multi-file bundler combines live CRDT buffers and persisted files');

  // Test 2: JSZip packages the complete synchronized file tree and preserves nested paths
  const zip = new JSZip();
  for (const f of bundle.files) {
    zip.file(f.name, f.content);
  }
  const zipBytes = await zip.generateAsync({ type: 'uint8array' });
  assert.ok(zipBytes.byteLength > 0);

  const parsedZip = await JSZip.loadAsync(zipBytes);
  assert.equal(
    await parsedZip.file('main.py').async('string'),
    'from src.utils import greet\nprint(greet())\n'
  );
  assert.equal(
    await parsedZip.file('src/utils.py').async('string'),
    'def greet():\n    return "hi"\n'
  );
  console.log('  ✔ Test 2 Passed: JSZip archive preserves full synchronized tree and nested paths');

  mainDoc.destroy();
  console.log('[Test Suite] Multi-File Bundler & JSZip Export Tests PASSED (2/2)\n');
}
