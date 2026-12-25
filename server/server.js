const express = require('express');
const cors = require('cors');
const config = require('./config/env');
const aiRoutes = require('./routes/ai.routes');
const logger = require('./utils/logger');

const app = express();

// Render sits behind one trusted reverse proxy; use the forwarded client IP for rate limits.
app.set('trust proxy', 1);

const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,https://mind-mesh-one-mu.vercel.app')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);

app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header (health checks and server-to-server calls)
    // are allowed. Browser origins must be explicitly configured.
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  maxAge: 600,
}));

app.use(express.json({ limit: '32kb', strict: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'active', platform: 'MindMesh Orchestration Engine' });
});

app.use('/api/ai', aiRoutes);

// Keep malformed JSON and CORS failures from returning stack traces.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ success: false, error: 'Invalid JSON request body.' });
  }
  if (error.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ success: false, error: 'Origin not allowed.' });
  }
  logger.error('Unhandled request middleware error.');
  return res.status(500).json({ success: false, error: 'Internal server error.' });
});

app.listen(config.port, () => {
  logger.success(`🚀 MindMesh Server running at http://localhost:${config.port}`);
});
