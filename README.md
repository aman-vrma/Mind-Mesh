# MindMesh

> Where AI minds collaborate to produce better answers.

MindMesh is a multi-AI collaboration platform. It orchestrates multiple AI models so one can analyze a task, another can review the proposal, and the system can synthesize a final response.

[![Live Demo](https://img.shields.io/badge/Live-Demo-blue?style=for-the-badge)](https://mind-mesh-one-mu.vercel.app/)
[![Backend Health](https://img.shields.io/badge/Backend-Health-green?style=for-the-badge)](https://mind-mesh-x29v.onrender.com/api/health)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![CI](https://github.com/aman-vrma/Mind-Mesh/actions/workflows/ci.yml/badge.svg)](https://github.com/aman-vrma/Mind-Mesh/actions/workflows/ci.yml)

## Live project

- **Frontend:** https://mind-mesh-one-mu.vercel.app/
- **Backend health:** https://mind-mesh-x29v.onrender.com/api/health

The hosted frontend uses the hosted backend. AI requests require valid Gemini and OpenRouter API keys configured on the backend.

## Features

- **Multi-AI collaboration:** Gemini architect and OpenRouter reviewer workflow.
- **Orchestration:** task classification, team modes, multi-round refinement and convergence detection.
- **Live progress:** Server-Sent Events (SSE) stream collaboration events to the UI.
- **Reconnect handling:** frontend reconnect logic for interrupted streams.
- **Dialogue visualization:** inspect the collaboration process as it happens.
- **Session history:** recent sessions are stored locally in the browser (up to 20).
- **Responsive UI:** React-based interface for desktop and mobile.

## How it works

```text
User task
   |
MindMesh orchestration engine
   |
Gemini - initial analysis / proposal
   |
OpenRouter - review / convergence feedback
   |
Optional refinement rounds (up to 4)
   |
Gemini - final synthesis
   |
Final response
```

Team modes include `auto`, `dual_mind`, `dev_squad`, and `research_team`.

## Technology

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Backend | Node.js, Express 5 |
| Architect provider | Google Gemini via `@google/genai` |
| Reviewer provider | OpenRouter via the OpenAI SDK |
| Streaming | Server-Sent Events (SSE) |
| Deployment | Vercel (frontend), Render (backend) |

## Run locally

### Requirements

- Node.js 22 recommended (CI uses Node.js 22).
- npm.
- A Google Gemini API key.
- An OpenRouter API key.

### 1. Clone

```bash
git clone https://github.com/aman-vrma/Mind-Mesh.git
cd Mind-Mesh
```

### 2. Configure and start the backend

```bash
cd server
npm ci
```

Create a root `.env` file (or `server/.env`) with:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.6-flash
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openrouter/free
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
AI_RATE_LIMIT_MAX=20
```

Start the backend:

```bash
node server.js
```

The backend listens on `http://localhost:5000`.

### 3. Start the frontend

In a second terminal:

```bash
cd client
npm ci
```

Create `client/.env.local`:

```env
VITE_API_URL=http://localhost:5000
```

Then run:

```bash
npm run dev
```

Open http://localhost:5173.

## Configuration

### Backend environment variables

| Variable | Required | Description |
|---|---:|---|
| `GEMINI_API_KEY` | Yes | Gemini provider API key. |
| `OPENROUTER_API_KEY` | Yes | OpenRouter provider API key. |
| `PORT` | No | Backend port; defaults to 5000. |
| `GEMINI_MODEL` | No | Gemini model; defaults to `gemini-3.6-flash`. |
| `OPENROUTER_MODEL` | No | OpenRouter model; defaults to `openrouter/free`. |
| `ALLOWED_ORIGINS` | No | Comma-separated browser origins allowed by CORS. Defaults to local development origins and the hosted frontend. |
| `AI_RATE_LIMIT_MAX` | No | AI requests per IP per 15-minute window; defaults to 20. |

Never commit API keys or put provider keys in frontend environment variables. Keep secrets in local environment files or your hosting provider's secret settings.

### Frontend environment variable

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend base URL, e.g. `http://localhost:5000` locally or your Render URL in production. |

## API

### Health check

`GET /api/health`

Returns a basic backend health response.

### Submit a task

`POST /api/ai/task`

Example request:

```json
{
  "task": "Explain how a secure session system works",
  "mode": "auto",
  "history": []
}
```

### Stream a task

`POST /api/ai/task/stream`

Uses the same JSON request body and returns Server-Sent Events. The frontend uses POST so prompts and conversation history are not placed in URL query strings.

Supported modes: `auto`, `dual_mind`, `dev_squad`, `research_team`.

Request limits currently include an 8,000-character task, up to 12 history messages, and bounded history content. AI routes are rate-limited per IP.

## Tests and CI

Run backend tests:

```bash
cd server
npm ci
npm test
```

Build the frontend:

```bash
cd client
npm ci
npm run build
```

GitHub Actions runs backend tests and the frontend production build for pull requests and relevant pushes.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Vercel and Render configuration. In production, configure the backend's `ALLOWED_ORIGINS` to include the exact frontend origin and set the frontend's `VITE_API_URL` to the backend URL.

## Security

Please do not report vulnerabilities in public issues. Read [SECURITY.md](./SECURITY.md) for responsible disclosure guidance. Never include API keys, private prompts, or personal information in bug reports.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md), search existing issues first, and open a focused pull request. Bug reports and feature requests can use the repository's issue templates.

## Roadmap

- Additional model providers.
- Conversation export.
- Multi-language support.
- More collaboration modes and configurable AI personas.
- Further reliability, observability and security improvements.

## License

MindMesh is released under the [MIT License](./LICENSE).

## Maintainer

**Aman Verma**  
GitHub: [@aman-vrma](https://github.com/aman-vrma)

If MindMesh is useful to you, consider starring the repository and sharing feedback through GitHub issues.
