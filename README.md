# Assistant.ai

Production-level full-stack AI assistant web app.

## Stack

- Frontend: React + Tailwind CSS + TypeScript (Vite)
- Backend: FastAPI (Python)
- AI: OpenAI Chat Completions (streaming + function calling)
- Database: PostgreSQL
- Auth: JWT

## Core Features Implemented

- Chat UI with modern split layout
- Real-time streaming responses (`/chat/stream`, SSE)
- Per-user conversation history (`/history`)
- AI capabilities:
  - General Q&A
  - Code debugging/explanation patterns
  - Summaries
  - Structured output endpoint
- File upload + summarization (`/upload`)
- Prompt suggestions (`/chat/suggestions`)
- JWT auth (`/auth/signup`, `/auth/login`)
- Rate limiting (auth/chat/upload)
- Role-aware responses (`student`, `developer`, `general`)
- Dockerized local stack (`docker-compose`)

## Project Structure

```text
.
├── backend
│   ├── app
│   │   ├── api
│   │   │   ├── deps.py
│   │   │   └── routes
│   │   │       ├── auth.py
│   │   │       ├── chat.py
│   │   │       ├── history.py
│   │   │       └── upload.py
│   │   ├── core
│   │   │   ├── config.py
│   │   │   ├── logging.py
│   │   │   └── security.py
│   │   ├── db
│   │   │   ├── database.py
│   │   │   └── models.py
│   │   ├── schemas
│   │   │   ├── auth.py
│   │   │   ├── chat.py
│   │   │   └── history.py
│   │   ├── services
│   │   │   ├── ai_service.py
│   │   │   ├── file_service.py
│   │   │   └── prompting.py
│   │   └── main.py
│   ├── .env.example
│   ├── Dockerfile
│   └── requirements.txt
├── frontend
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   ├── hooks
│   │   ├── types
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── .env.example
│   ├── Dockerfile
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── .env.example
└── docker-compose.yml
```

## Setup

### 1) Environment files

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Set `backend/.env`:

- `OPENAI_API_KEY`
- `SECRET_KEY` (long random value)
- `DATABASE_URL` (already configured for docker-compose by default)

### 2) Run with Docker (recommended)

```bash
docker compose up --build
```

Services:

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- Health: http://localhost:8000/health

### 3) Run locally without Docker

Backend:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

- `POST /auth/signup`
- `POST /auth/login`
- `POST /chat`
- `POST /chat/stream` (SSE)
- `POST /chat/suggestions`
- `POST /chat/structured`
- `GET /history`
- `POST /upload`

## Production Notes

This is built in a production-oriented style (modular code, typed contracts, error handling, env-based config, Docker), but for a hardened production deployment you should also add:

- DB migrations (Alembic)
- Refresh-token strategy + token revocation
- Centralized observability/metrics/tracing
- Background job queue for heavy file pipelines
- Secret manager integration
