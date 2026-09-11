import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const source = path.resolve(__dirname, '../node_modules/monaco-editor/min/vs');
const target = path.resolve(__dirname, '../public/monaco-editor/min/vs');

if (!fs.existsSync(source)) {
  console.log('[copy-monaco] monaco-editor/min/vs not found, skipping copy.');
  process.exit(0);
}

fs.mkdirSync(target, { recursive: true });
fs.cpSync(source, target, { recursive: true });
console.log(`[copy-monaco] Successfully copied local Monaco assets to ${target}`);
