/**
 * Modular Unit Tests for Auth Redirect Guard (Open-Redirect Prevention)
 * Path: client/tests/auth/redirectGuard.test.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const guardSourcePath = path.resolve(__dirname, '../../features/auth/redirectGuard.ts');

async function loadRedirectGuard() {
  const source = fs.readFileSync(guardSourcePath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  });
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled.outputText).toString('base64')}`;
  return import(dataUrl);
}

export async function runRedirectGuardTests() {
  console.log('[Test Suite] Running Auth Redirect Guard Tests...');
  const { sanitizeRedirectPath } = await loadRedirectGuard();

  // Valid relative application paths
  assert.equal(sanitizeRedirectPath('/dashboard'), '/dashboard');
  assert.equal(sanitizeRedirectPath('/workspace/123e4567-e89b-12d3-a456-426614174000'), '/workspace/123e4567-e89b-12d3-a456-426614174000');
  assert.equal(sanitizeRedirectPath('/invite/abc_123?ref=mail'), '/invite/abc_123?ref=mail');
  assert.equal(sanitizeRedirectPath('  /dashboard  '), '/dashboard');

  // Reject open redirects & malformed inputs
  assert.equal(sanitizeRedirectPath('https://evil.com'), '/dashboard');
  assert.equal(sanitizeRedirectPath('http://evil.com/dashboard'), '/dashboard');
  assert.equal(sanitizeRedirectPath('//evil.com'), '/dashboard');
  assert.equal(sanitizeRedirectPath('/\\evil.com'), '/dashboard');
  assert.equal(sanitizeRedirectPath('javascript:alert(1)'), '/dashboard');
  assert.equal(sanitizeRedirectPath('/dashboard\r\nLocation: https://evil.com'), '/dashboard');
  assert.equal(sanitizeRedirectPath('/dashboard\0'), '/dashboard');
  assert.equal(sanitizeRedirectPath(null), '/dashboard');
  assert.equal(sanitizeRedirectPath(''), '/dashboard');

  console.log('  ✔ Allows safe relative routes and blocks open-redirect payloads');
  console.log('[Test Suite] Auth Redirect Guard Tests PASSED\n');
}

if (process.argv[1]?.endsWith('redirectGuard.test.mjs')) {
  runRedirectGuardTests().catch((err) => {
    console.error('Test Failed:', err);
    process.exit(1);
  });
}
