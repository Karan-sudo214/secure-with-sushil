import assert from 'node:assert/strict';
import { runConciergeTurn } from '../src/server/ai.ts';

// Exercise the deterministic safe fallback without contacting a paid AI provider.
process.env['GEMINI_API_KEY'] = '';
process.env['GOOGLE_API_KEY'] = '';
process.env['gemini_key'] = '';

async function main() {
  const waitingPeriod = await runConciergeTurn([], 'What is a mediclaim waiting period?');
  assert.equal(waitingPeriod.degraded, true);
  assert.equal(waitingPeriod.detectedTopic, 'Health & Mediclaim');
  assert.match(waitingPeriod.reply, /waiting period/i);
  assert.match(waitingPeriod.reply, /policy wording/i);

  const nominee = await runConciergeTurn([], 'What is the difference between a nominee and a legal heir?');
  assert.equal(nominee.degraded, true);
  assert.equal(nominee.detectedTopic, 'Inheritance & Succession');
  assert.match(nominee.reply, /legal heir/i);

  console.log('PASS: AI fallback returns safe mediclaim guidance without a provider key');
  console.log('PASS: AI fallback returns safe nominee guidance without a provider key');
  console.log('\nALL 2 AI fallback tests passed.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
