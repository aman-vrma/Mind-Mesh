const express = require('express');
const router = express.Router();
const aiService = require('../services/ai.service');
const logger = require('../utils/logger');
const { validateTaskPayload, createRateLimiter } = require('../security');

const aiRateLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Math.max(1, Math.min(1000, Number.parseInt(process.env.AI_RATE_LIMIT_MAX || '20', 10) || 20)),
});

router.use(aiRateLimit);

router.post('/task', async (req, res) => {
  const validation = validateTaskPayload(req.body);
  if (!validation.valid) {
    return res.status(400).json({ success: false, error: validation.error });
  }

  try {
    const { task, history, mode } = validation.value;
    const result = await aiService.processTask(task, null, { history, mode });
    return res.status(200).json(result);
  } catch (error) {
    logger.error('API task processing failed.');
    return res.status(500).json({
      success: false,
      error: 'Task processing failed. Please try again later.',
    });
  }
});

const handleTaskStream = async (req, res) => {
  let payload;

  if (req.method === 'POST') {
    payload = req.body;
  } else {
    let history = [];
    if (req.query.history !== undefined) {
      try {
        history = JSON.parse(req.query.history);
      } catch {
        return res.status(400).json({ success: false, error: 'History must be valid JSON.' });
      }
    }
    payload = { task: req.query.task, history, mode: req.query.mode };
  }

  const validation = validateTaskPayload(payload);
  if (!validation.valid) {
    return res.status(400).json({ success: false, error: validation.error });
  }

  const { task, history, mode } = validation.value;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendSSE = (eventData) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(eventData)}\n\n`);
  };

  try {
    await aiService.processTask(task, sendSSE, { history, mode });
    if (!res.writableEnded) {
      res.write('event: done\ndata: {}\n\n');
      res.end();
    }
  } catch (error) {
    logger.error('SSE task processing failed.');
    sendSSE({
      event: 'pipeline_error',
      error: 'Task processing failed. Please try again later.',
    });
    if (!res.writableEnded) res.end();
  }
};

router.get('/task/stream', handleTaskStream);
router.post('/task/stream', handleTaskStream);

module.exports = router;
