const ALLOWED_MODES = new Set([
  'auto',
  'dual_mind',
  'dev_squad',
  'research_team',
]);

const MAX_TASK_LENGTH = 8_000;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_ITEM_LENGTH = 4_000;
const MAX_HISTORY_TOTAL_LENGTH = 16_000;
const ALLOWED_HISTORY_ROLES = new Set([
  'user', 'aria', 'architect', 'gemini', 'nexus', 'reviewer', 'openrouter',
  'cipher', 'coder', 'aegis', 'security', 'atlas', 'researcher',
  'orion', 'critic', 'orchestrator', 'synthesizer',
]);

function validateTaskPayload(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }

  if (typeof payload.task !== 'string' || payload.task.trim().length === 0) {
    return { valid: false, error: 'Task is required.' };
  }

  const task = payload.task.trim();
  if (task.length > MAX_TASK_LENGTH) {
    return { valid: false, error: `Task must be ${MAX_TASK_LENGTH} characters or fewer.` };
  }

  const mode = payload.mode === undefined ? 'auto' : payload.mode;
  if (typeof mode !== 'string' || !ALLOWED_MODES.has(mode)) {
    return { valid: false, error: 'Mode must be auto, dual_mind, dev_squad, or research_team.' };
  }

  const history = payload.history === undefined ? [] : payload.history;
  if (!Array.isArray(history) || history.length > MAX_HISTORY_ITEMS) {
    return { valid: false, error: `History must be an array with at most ${MAX_HISTORY_ITEMS} items.` };
  }

  let historyLength = 0;
  const safeHistory = [];

  for (const item of history) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Each history item must be an object.' };
    }
    if (typeof item.role !== 'string' || !ALLOWED_HISTORY_ROLES.has(item.role.toLowerCase())) {
      return { valid: false, error: 'Each history item must have a valid role.' };
    }
    if (typeof item.content !== 'string' || item.content.length > MAX_HISTORY_ITEM_LENGTH) {
      return { valid: false, error: `Each history item must contain at most ${MAX_HISTORY_ITEM_LENGTH} characters.` };
    }

    historyLength += item.content.length;
    if (historyLength > MAX_HISTORY_TOTAL_LENGTH) {
      return { valid: false, error: `Combined history must be ${MAX_HISTORY_TOTAL_LENGTH} characters or fewer.` };
    }

    // Only pass the fields the orchestrator needs; ignore client-supplied metadata.
    safeHistory.push({ role: item.role.toLowerCase(), content: item.content });
  }

  return { valid: true, value: { task, mode, history: safeHistory } };
}

function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 20,
  maxBuckets = 10_000,
  now = Date.now,
} = {}) {
  const buckets = new Map();
  let requestCount = 0;

  return function rateLimit(req, res, next) {
    const currentTime = now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let bucket = buckets.get(key);

    if (!bucket || currentTime - bucket.startedAt >= windowMs) {
      if (bucket) buckets.delete(key);
      if (buckets.size >= maxBuckets) {
        for (const [ip, entry] of buckets) {
          if (currentTime - entry.startedAt >= windowMs) buckets.delete(ip);
        }
        // Bound memory if many distinct client IPs appear within one window.
        if (buckets.size >= maxBuckets) buckets.delete(buckets.keys().next().value);
      }
      bucket = { startedAt: currentTime, count: 0 };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    requestCount += 1;

    if (requestCount % 256 === 0) {
      for (const [ip, entry] of buckets) {
        if (currentTime - entry.startedAt >= windowMs) buckets.delete(ip);
      }
    }

    const remaining = Math.max(0, max - bucket.count);
    const resetSeconds = Math.max(1, Math.ceil((bucket.startedAt + windowMs - currentTime) / 1000));
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (bucket.count > max) {
      res.setHeader('Retry-After', String(resetSeconds));
      return res.status(429).json({
        success: false,
        error: 'Too many requests. Please wait before trying again.',
      });
    }

    return next();
  };
}

module.exports = {
  ALLOWED_MODES,
  MAX_TASK_LENGTH,
  MAX_HISTORY_ITEMS,
  MAX_HISTORY_ITEM_LENGTH,
  MAX_HISTORY_TOTAL_LENGTH,
  ALLOWED_HISTORY_ROLES,
  validateTaskPayload,
  createRateLimiter,
};
