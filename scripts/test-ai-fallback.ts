import assert from 'node:assert/strict';
import { runConciergeTurn } from '../src/server/ai.ts';

// Exercise the deterministic safe fallback without contacting a paid AI provider.
process.env['GEMINI_API_KEY'] = '';
process.env['GOOGLE_API_KEY'] = '';
process.env['gemini_key'] = '';
process.env['OPENROUTER_API_KEY'] = '';
process.env['chatbot_key'] = '';

function mockSseResponse(content: string): Response {
  const newline = String.fromCharCode(10);
  const payload = [
    `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}`,
    'data: [DONE]',
  ].join(newline + newline) + newline + newline;
  return new Response(payload, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

function mockSseResponseWithoutFinalNewline(content: string): Response {
  const newline = String.fromCharCode(10);
  const payload = [
    `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}`,
    'data: [DONE]',
  ].join(newline + newline);
  return new Response(payload, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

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
    mockSseResponse('A co-payment is the share of an eligible claim paid by the policyholder.')) as typeof fetch;

  try {
    const aliasKeyReply = await runConciergeTurn([], 'What does co-payment mean?');
    assert.equal(aliasKeyReply.degraded, undefined);
    assert.match(aliasKeyReply.reply, /share of an eligible claim/i);
  } finally {
    globalThis.fetch = originalFetchForAlias;
    process.env['GEMINI_API_KEY'] = '';
  }

  // A provider may close the stream without a trailing newline after [DONE].
  // The parser must still retain the complete answer rather than showing a connection error.
  process.env['OPENROUTER_API_KEY'] = 'test-openrouter-key';
  const originalFetchForFinalFrame = globalThis.fetch;
  globalThis.fetch = (async () =>
    mockSseResponseWithoutFinalNewline('A co-payment is the share of an eligible claim paid by the policyholder.')) as typeof fetch;
  try {
    const finalFrameReply = await runConciergeTurn([], 'What does co-payment mean?');
    assert.match(finalFrameReply.reply, /share of an eligible claim/i);
    assert.equal(finalFrameReply.degraded, undefined);
  } finally {
    globalThis.fetch = originalFetchForFinalFrame;
    process.env['OPENROUTER_API_KEY'] = '';
  }

  // A 429 must not trigger a second free-model attempt: both requests share
  // the same account quota, and failed attempts count against that quota.
  const originalFetchFor429 = globalThis.fetch;
  let rateLimitRequestCount = 0;
  process.env['OPENROUTER_API_KEY'] = 'test-openrouter-key';
  globalThis.fetch = (async () => {
    rateLimitRequestCount += 1;
    return new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': '30' },
    });
  }) as typeof fetch;
  try {
    const rateLimited = await runConciergeTurn([], 'Explain term insurance simply.');
    assert.equal(rateLimited.degraded, true);
    assert.equal(rateLimitRequestCount, 1);
    assert.match(rateLimited.reply, /temporary connection issue/i);
  } finally {
    globalThis.fetch = originalFetchFor429;
    process.env['OPENROUTER_API_KEY'] = '';
  }

  // Simulate a provider returning an unsafe numeric waiting-period estimate.
  const originalFetch = globalThis.fetch;
  process.env['OPENROUTER_API_KEY'] = 'test-openrouter-key';
  globalThis.fetch = (async () =>
    mockSseResponse('A waiting period is a set-off time. Some plans require 3–6 months before you can file a claim.')) as typeof fetch;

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
  console.log('PASS: final SSE frames without a trailing newline are parsed correctly');
  console.log('PASS: HTTP 429 does not trigger a second quota-consuming model request');
  console.log('\nALL 6 AI tests passed.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
