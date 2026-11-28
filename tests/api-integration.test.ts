/**
 * API route integration tests (middleware, validation, streaming, and error envelopes).
 * Run with: node --loader ./scripts/loader.mjs --experimental-strip-types tests/api-integration.test.ts
 */
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.ACCESS_CODE = 'test-secret-code';
process.env.SARVAM_API_KEY = 'sk_test_mock_sarvam_key';
process.env.SEARCH_API_KEY = 'test_search_key';

import { GET as healthGet } from '../src/app/api/health/route.ts';
import { POST as understandPost } from '../src/app/api/understand/route.ts';
import { POST as draftPost } from '../src/app/api/draft/route.ts';
import { POST as commandPost } from '../src/app/api/command/route.ts';
import { POST as translatePost } from '../src/app/api/translate/route.ts';
import { POST as ttsPost } from '../src/app/api/tts/route.ts';
import { GET as visionStatusGet } from '../src/app/api/vision/status/route.ts';
import { POST as sttPost } from '../src/app/api/stt/route.ts';
import { checkRateLimit, checkDailyLimit } from '../src/server/rate-limit.ts';

function createRequest(
  url: string,
  method = 'POST',
  body?: unknown,
  headers?: Record<string, string>,
): Request {
  const h = new Headers(headers || {});
  if (body && !h.has('content-type')) {
    h.set('content-type', 'application/json');
  }
  return new Request(url, {
    method,
    headers: h,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function withMockFetch(
  handler: (url: string, init?: RequestInit) => Promise<Response>,
  fn: () => Promise<void>,
): Promise<void> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    return handler(url, init);
  }) as typeof fetch;

  try {
    await fn();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

// ── 1. Health Route ──────────────────────────────────────────────────────────

test('GET /api/health succeeds without access code', async () => {
  const res = await healthGet();
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.service, 'munshi-backend');
});

// ── 2. Open Access & Middleware Protection ───────────────────────────────────

test('Routes allow open access without requiring an access code', async () => {
  await withMockFetch(
    async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                detectedDocTypeId: 'grievance',
                docTypeConfidence: 0.92,
                extractedFacts: [],
                missingFacts: [],
              }),
            },
          },
        ],
      }),
    async () => {
      const req = createRequest('http://localhost:3000/api/understand', 'POST', {
        docTypeId: 'grievance',
        segments: [],
        docs: [],
        inputLang: 'hi-IN',
      });

      const res = await understandPost(req);
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.docType, 'grievance');
    },
  );
});

test('Protected routes reject requests when REQUIRE_ACCESS_CODE is explicitly enabled', async () => {
  process.env.REQUIRE_ACCESS_CODE = 'true';
  try {
    const req = createRequest(
      'http://localhost:3000/api/command',
      'POST',
      { text: 'make it firmer', draft: {}, case: {} },
      { 'x-access-code': 'wrong-code-here' },
    );

    const res = await commandPost(req);
    assert.equal(res.status, 403);
    const data = await res.json();
    assert.equal(data.code, 'ACCESS_DENIED');
  } finally {
    delete process.env.REQUIRE_ACCESS_CODE;
  }
});

test('Protected routes propagate x-request-id in error envelopes', async () => {
  const customReqId = 'req_custom_trace_987';
  const req = createRequest(
    'http://localhost:3000/api/command',
    'POST',
    {},
    {
      'x-access-code': 'test-secret-code',
      'x-request-id': customReqId,
    },
  );

  const res = await commandPost(req);
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.requestId, customReqId);
  assert.equal(data.code, 'VALIDATION_FAILED');
});

// ── 3. Request Body Validation ───────────────────────────────────────────────

test('Validation: rejects malformed bodies with 400 VALIDATION_FAILED', async () => {
  const req = createRequest(
    'http://localhost:3000/api/understand',
    'POST',
    { docTypeId: 123 },
    { 'x-access-code': 'test-secret-code' },
  );

  const res = await understandPost(req);
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.code, 'VALIDATION_FAILED');
});

test('Validation: GET /api/vision/status requires jobId parameter', async () => {
  const req = new Request('http://localhost:3000/api/vision/status', {
    headers: { 'x-access-code': 'test-secret-code' },
  });

  const res = await visionStatusGet(req);
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.code, 'VALIDATION_FAILED');
  assert.match(data.message, /Missing 'jobId'/);
});

// ── 4. Rate Limiter In-Memory Store ─────────────────────────────────────────

test('Rate limiter increments and blocks after limits are exceeded', async () => {
  const testIp = '192.0.2.99';

  let allowed = true;
  for (let i = 0; i < 35; i++) {
    allowed = await checkRateLimit(testIp);
    if (!allowed) break;
  }
  assert.equal(allowed, false);
});

test('Daily resource limits enforce caps on vision, stt, and lookups', async () => {
  const testIp = '198.51.100.42';

  for (let i = 0; i < 20; i++) {
    const ok = await checkDailyLimit(testIp, 'lookups', 1);
    assert.equal(ok, true);
  }

  const blocked = await checkDailyLimit(testIp, 'lookups', 1);
  assert.equal(blocked, false);
});

// ── 5. Speech-to-Text Route ──────────────────────────────────────────────────

test('POST /api/stt returns empty segments on micro-click recordings without error', async () => {
  const formData = new FormData();
  formData.append('audio', new Blob(['short'], { type: 'audio/webm' }), 'audio.webm');
  formData.append('lang', 'auto');

  const req = new Request('http://localhost:3000/api/stt', {
    method: 'POST',
    headers: { 'x-access-code': 'test-secret-code' },
    body: formData,
  });

  const res = await sttPost(req);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.deepEqual(data, { segments: [] });
});

test('POST /api/stt rejects missing audio field with 400 VALIDATION_FAILED', async () => {
  const formData = new FormData();
  formData.append('lang', 'hi-IN');

  const req = new Request('http://localhost:3000/api/stt', {
    method: 'POST',
    headers: { 'x-access-code': 'test-secret-code' },
    body: formData,
  });

  const res = await sttPost(req);
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.equal(data.code, 'VALIDATION_FAILED');
});

// ── 6. Draft, Translate & TTS Routes (Mocked Upstream) ───────────────────────

test('POST /api/draft streams NDJSON frames and appends locked disclaimer for RTI', async () => {
  await withMockFetch(
    async () =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({
                blocks: [
                  { role: 'subject', text: 'RTI Request for Road Repair', evidenceSnippet: 'road repair' },
                  { role: 'body', text: 'Please share expenditure details for road repair.', evidenceSnippet: 'road repair' },
                ],
              }),
            },
          },
        ],
      }),
    async () => {
      const req = createRequest('http://localhost:3000/api/draft', 'POST', {
        case: {
          caseId: 'case_rti_1',
          docType: 'rti',
          docTypeSource: 'user',
          params: {},
          inputLang: 'en-IN',
          segments: [{ id: 's1', startMs: 0, endMs: 1000, text: 'road repair details', lang: 'en-IN' }],
          evidence: [{ id: 'ev_1', kind: 'speech', segmentId: 's1', snippet: 'road repair' }],
          docs: [],
          facts: [],
          missing: [],
          contacts: [],
          round: 0,
        },
        letterLang: 'en-IN',
        tone: { id: 'formal' },
        params: {},
        today: '2026-11-28',
      });

      const res = await draftPost(req);
      assert.equal(res.status, 200);
      const raw = await res.text();
      const frames = raw
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line));

      const doneFrame = frames.find((f) => f.type === 'done');
      assert.ok(doneFrame, 'Expected done event in NDJSON stream');
      const disclaimer = doneFrame.draft.blocks.find((b: { role: string }) => b.role === 'disclaimer');
      assert.ok(disclaimer, 'RTI draft must carry disclaimer block');
      assert.equal(disclaimer.locked, true);
    },
  );
});

test('POST /api/draft preserves AppError codes in NDJSON error frames', async () => {
  await withMockFetch(
    async () =>
      new Response(JSON.stringify({ message: 'Bad upstream payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    async () => {
      const req = createRequest(
        'http://localhost:3000/api/draft',
        'POST',
        {
          case: {
            caseId: 'case_err_1',
            docType: 'general_letter',
            docTypeSource: 'user',
            params: {},
            inputLang: 'en-IN',
            segments: [],
            evidence: [],
            docs: [],
            facts: [],
            missing: [],
            contacts: [],
            round: 0,
          },
          letterLang: 'en-IN',
          tone: { id: 'formal' },
          params: {},
          today: '2026-11-28',
        },
        { 'x-request-id': 'req_stream_err' },
      );

      const res = await draftPost(req);
      const frames = (await res.text())
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line));
      const errFrame = frames.find((f) => f.type === 'error');
      assert.ok(errFrame);
      assert.equal(errFrame.error.code, 'UPSTREAM_ERROR');
      assert.equal(errFrame.error.requestId, 'req_stream_err');
    },
  );
});

test('POST /api/translate translates blocks and preserves identifiers', async () => {
  await withMockFetch(
    async (_url, init) => {
      const body = JSON.parse(String(init?.body || '{}'));
      return Response.json({
        translated_text: `Translated(${body.input})`,
      });
    },
    async () => {
      const req = createRequest('http://localhost:3000/api/translate', 'POST', {
        draft: {
          caseId: 'case_tr_1',
          version: 1,
          lang: 'en-IN',
          docType: 'grievance',
          layout: 'letter',
          tone: { id: 'formal' },
          blocks: [
            {
              id: 'b1',
              role: 'body',
              text: 'Account 123456 is overbilled.',
              evidenceIds: ['ev_1'],
              grounding: 'verified',
            },
          ],
        },
        targetLang: 'hi-IN',
      });

      const res = await translatePost(req);
      assert.equal(res.status, 200);
      const translated = await res.json();
      assert.equal(translated.lang, 'hi-IN');
      assert.equal(translated.version, 2);
      assert.equal(translated.blocks[0].grounding, 'verified');
    },
  );
});

test('POST /api/tts validates supported languages and returns audio chunks', async () => {
  const invalidReq = createRequest('http://localhost:3000/api/tts', 'POST', {
    text: 'Hello',
    lang: 'xx-YY',
  });
  const invalidRes = await ttsPost(invalidReq);
  assert.equal(invalidRes.status, 400);
  const invalidData = await invalidRes.json();
  assert.equal(invalidData.code, 'UNSUPPORTED_LANGUAGE');

  await withMockFetch(
    async () => Response.json({ audios: ['UklGRg=='] }),
    async () => {
      const validReq = createRequest('http://localhost:3000/api/tts', 'POST', {
        text: 'Namaste',
        lang: 'hi-IN',
      });
      const validRes = await ttsPost(validReq);
      assert.equal(validRes.status, 200);
      const validData = await validRes.json();
      assert.deepEqual(validData.audios, ['UklGRg==']);
    },
  );
});
