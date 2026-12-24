import assert from 'node:assert/strict';
import { runConciergeTurn } from '../src/server/ai.ts';

// Exercise the deterministic safe fallback without contacting a paid AI provider.
process.env['GEMINI_API_KEY'] = '';
process.env['GOOGLE_API_KEY'] = '';
process.env['gemini_key'] = '';
process.env['OPENROUTER_API_KEY'] = '';
process.env['chatbot_key'] = '';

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

  // Verify that an OpenRouter key kept under the former Gemini environment name is still found.
  const originalFetchForAlias = globalThis.fetch;
  process.env['OPENROUTER_API_KEY'] = '';
  process.env['chatbot_key'] = '';
  process.env['GEMINI_API_KEY'] = 'test-openrouter-key';
  globalThis.fetch = (async () =>
    new Response(
      `data: ${JSON.stringify({
        choices: [{ delta: { content: 'A co-payment is the share of an eligible claim paid by the policyholder.' } }],
      })}\\n\\ndata: [DONE]\\n\\n`,
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    )) as typeof fetch;

  try {
    const aliasKeyReply = await runConciergeTurn([], 'What does co-payment mean?');
    assert.equal(aliasKeyReply.degraded, undefined);
    assert.match(aliasKeyReply.reply, /share of an eligible claim/i);
  } finally {
    globalThis.fetch = originalFetchForAlias;
    process.env['GEMINI_API_KEY'] = '';
  }

  // Simulate a provider returning an unsafe numeric waiting-period estimate.
  const originalFetch = globalThis.fetch;
  process.env['OPENROUTER_API_KEY'] = 'test-openrouter-key';
  globalThis.fetch = (async () =>
    new Response(
      `data: ${JSON.stringify({
        choices: [{ delta: { content: 'A waiting period is a set-off time. Some plans require 3–6 months before you can file a claim.' } }],
      })}\n\ndata: [DONE]\n\n`,
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
    )) as typeof fetch;

  try {
    const guarded = await runConciergeTurn([], 'What is a mediclaim waiting period?');
    assert.equal(guarded.degraded, true);
    assert.match(guarded.reply, /policy wording/i);
    assert.doesNotMatch(guarded.reply, /\b\d+\s*(?:days?|weeks?|months?|years?)\b/i);
  } finally {
    globalThis.fetch = originalFetch;
    process.env['OPENROUTER_API_KEY'] = '';
  }

  console.log('PASS: AI fallback returns safe mediclaim guidance without a provider key');
  console.log('PASS: AI fallback returns safe nominee guidance without a provider key');
  console.log('PASS: unsafe generated waiting-period durations are replaced with safe guidance');
  console.log('PASS: OpenRouter keys stored in the legacy Gemini environment slot are recognised');
  console.log('\nALL 4 AI fallback tests passed.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
