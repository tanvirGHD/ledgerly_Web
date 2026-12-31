"use strict";

/**
 * Lightweight local smoke/load check (no production traffic).
 * Usage: node scripts/smoke.js [baseUrl] [requests] [concurrency]
 * Defaults: http://localhost:5000, 200 requests, 20 concurrent.
 * Hits only /api/health and an unauthenticated endpoint.
 */
const base = (process.argv[2] || "http://localhost:5000").replace(/\/+$/, "");
const total = Number(process.argv[3] || 200);
const concurrency = Number(process.argv[4] || 20);

async function hit(path, expected) {
  const started = Date.now();
  const res = await fetch(`${base}${path}`);
  await res.text();
  return { ok: res.status === expected, status: res.status, ms: Date.now() - started };
}

async function main() {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < total) {
      const i = next++;
      results.push(await hit(i % 2 ? "/api/transactions" : "/api/health", i % 2 ? 401 : 200));
    }
  }
  const started = Date.now();
  await Promise.all(Array.from({ length: concurrency }, worker));
  const elapsed = Date.now() - started;
  const failures = results.filter((r) => !r.ok);
  const latencies = results.map((r) => r.ms).sort((a, b) => a - b);
  const pct = (p) => latencies[Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))];
  console.log(
    `${total} requests, concurrency ${concurrency}, ${elapsed}ms total, ` +
      `${Math.round((total / elapsed) * 1000)} req/s, p50 ${pct(50)}ms, p95 ${pct(95)}ms, failures ${failures.length}`
  );
  if (failures.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(`Smoke check failed: ${err.message}`);
  process.exit(1);
});
