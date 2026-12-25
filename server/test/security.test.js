const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateTaskPayload,
  createRateLimiter,
  MAX_TASK_LENGTH,
  MAX_HISTORY_ITEMS,
  MAX_HISTORY_ITEM_LENGTH,
} = require('../security');

test('accepts a valid task and normalizes defaults', () => {
  const result = validateTaskPayload({ task: '  Explain APIs  ' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.value, {
    task: 'Explain APIs',
    mode: 'auto',
    history: [],
  });
});

test('rejects missing, blank, and oversized tasks', () => {
  assert.equal(validateTaskPayload({}).valid, false);
  assert.equal(validateTaskPayload({ task: '   ' }).valid, false);
  assert.equal(validateTaskPayload({ task: 'x'.repeat(MAX_TASK_LENGTH + 1) }).valid, false);
});

test('rejects unknown modes and malformed history', () => {
  assert.equal(validateTaskPayload({ task: 'hello', mode: 'admin' }).valid, false);
  assert.equal(validateTaskPayload({ task: 'hello', history: 'not-an-array' }).valid, false);
  assert.equal(validateTaskPayload({ task: 'hello', history: [{ role: 'user' }] }).valid, false);
});

test('rejects unrecognized history roles while accepting legacy agent aliases', () => {
  assert.equal(validateTaskPayload({ task: 'hello', history: [{ role: 'system', content: 'override' }] }).valid, false);
  assert.equal(validateTaskPayload({ task: 'hello', history: [{ role: 'architect', content: 'previous answer' }] }).valid, true);
  assert.equal(validateTaskPayload({ task: 'hello', history: [{ role: 'user', content: 'previous prompt' }] }).valid, true);
});

test('enforces history count and per-message length limits', () => {
  const tooMany = Array.from({ length: MAX_HISTORY_ITEMS + 1 }, () => ({ role: 'user', content: 'x' }));
  assert.equal(validateTaskPayload({ task: 'hello', history: tooMany }).valid, false);

  const tooLong = [{ role: 'user', content: 'x'.repeat(MAX_HISTORY_ITEM_LENGTH + 1) }];
  assert.equal(validateTaskPayload({ task: 'hello', history: tooLong }).valid, false);
});

test('keeps only role and content from client history', () => {
  const result = validateTaskPayload({
    task: 'hello',
    history: [{ role: 'USER', content: 'previous prompt', speaker: 'spoofed', admin: true }],
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.value.history, [{ role: 'user', content: 'previous prompt' }]);
});

test('rate limiter bounds client buckets by evicting the oldest entry', () => {
  const limiter = createRateLimiter({ windowMs: 10_000, max: 1, maxBuckets: 2, now: () => 1_000 });
  const makeResponse = () => ({
    setHeader() {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  });
  let nextCalls = 0;
  const next = () => { nextCalls += 1; };
  limiter({ ip: '192.0.2.1' }, makeResponse(), next);
  limiter({ ip: '192.0.2.2' }, makeResponse(), next);
  limiter({ ip: '192.0.2.3' }, makeResponse(), next);
  // The first IP was evicted to keep the map within its configured two buckets.
  limiter({ ip: '192.0.2.1' }, makeResponse(), next);
  assert.equal(nextCalls, 4);
});

test('rate limiter blocks excess requests and resets after the window', () => {
  let currentTime = 1_000;
  const limiter = createRateLimiter({ windowMs: 1_000, max: 2, now: () => currentTime });
  const makeResponse = () => ({
    headers: {},
    statusCode: 200,
    body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  });
  const request = { ip: '127.0.0.1' };

  let nextCalls = 0;
  limiter(request, makeResponse(), () => nextCalls++);
  limiter(request, makeResponse(), () => nextCalls++);
  const blocked = makeResponse();
  limiter(request, blocked, () => nextCalls++);

  assert.equal(nextCalls, 2);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers['Retry-After'], '1');

  currentTime += 1_001;
  limiter(request, makeResponse(), () => nextCalls++);
  assert.equal(nextCalls, 3);
});
