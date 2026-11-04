# Benchmarking Suite & IEEE Research Plan - Sync-Craft

## 1. Empirical Metrics

### Document Convergence Rate

The supplied specification targets 100 percent convergence across up to 20 concurrent clients under a 10 percent packet-drop condition.

```text
Convergence = (Identical final documents / Total connected clients) × 100
```

### Synchronization Latency

Measure keypress-to-render round-trip time using p95 and p99 statistics across 2, 5, 10, and 20 active typists.

### Offline Recovery Time

Measure the time required to exchange state vectors and merge buffered operations after reconnecting.

### CRDT Memory Overhead

Measure browser heap growth across a large number of insertions and deletions to study tombstone and synchronization overhead.

## 2. Puppeteer Stress Test

Expected location: `server/benchmarks/stress.js`.

The supplied test launches concurrent headless browsers, opens a shared workspace, types into Monaco, and then closes each browser.

Example shape:

```js
import puppeteer from 'puppeteer';

async function spawnBot(botId, roomUrl) {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.goto(roomUrl);
  await page.waitForSelector('.monaco-editor');

  for (let i = 0; i < 100; i++) {
    await page.keyboard.type(`// Bot ${botId} input line ${i}
`);
    await new Promise(r => setTimeout(r, 50));
  }

  await browser.close();
}
```

## 3. Validation Target

A research run should produce a reproducible report containing:

- client count
- packet-loss/latency conditions
- final document hashes
- convergence percentage
- p95 latency
- p99 latency
- offline recovery time
- memory observations
