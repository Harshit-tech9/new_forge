# Insight Forge — Real-Time Research Agent

## Concept & Vision

Insight Forge is a research companion that transforms scattered information into crystallized knowledge. It's not a chatbot that spits answers — it's a **thinking partner** that pulls live data, synthesizes it, and presents findings as an evolving, interconnected web of ideas. The experience should feel like having a knowledgeable colleague who's always reading, always connecting dots.

The aesthetic draws from **deep-sea exploration** — dark, vast, with bioluminescent points of light representing ideas surfacing from the depths. Information doesn't appear in lists; it **rises**.

---

## The Experience

### First Impression
A single search field dominates the screen — no menus, no clutter, no onboarding tour. Below it, a living canvas shows "insights" from previous sessions as glowing nodes. The empty state whispers: *"Ask anything. I'll pull the web."*

### The Flow
1. User types a question (e.g., "What's the current state of nuclear fusion breakthroughs in 2025?")
2. The canvas **reawakens** — nodes pulse, connections form
3. Two parallel streams appear:
   - **Sources** — Real-time cards showing what Tavily is finding (title, domain, relevance score)
   - **Synthesis** — Groq's response streaming in, formatted as structured insight blocks
4. When complete, the question becomes a **node** on the canvas, connected to the key facts that answered it

### The "Dive Deeper" Interaction
Each insight block has a subtle "expand" affordance. Clicking it:
- Fetches more context via Tavily
- Appends a deeper layer to the response
- Visualizes the new information as a child node branching from the parent

### Multi-Query Chaining
Users can ask follow-ups that naturally chain. The system remembers context and shows **"Related threads"** — prior questions that connect to the current topic.

---

## Tech Stack

### Backend — `backend/`
| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Runtime** | Python 3.10+ | Groq/Tavily SDKs, async HTTP |
| **API Framework** | FastAPI | Fast, typed, automatic OpenAPI docs |
| **LLM** | Groq SDK — `llama-3.3-70b-versatile` | Speed + cost efficiency for streaming |
| **Search** | Tavily Python SDK | Real-time web search with relevance scoring |
| **Validation** | Pydantic v2 | Request/response schemas |
| **Config** | python-dotenv | API key management |
| **Server** | Gunicorn + Uvicorn workers | Production-grade process management on EC2 |
| **CORS** | FastAPI CORSMiddleware | Configured for deployed domain |

### Frontend — `frontend/`
| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Framework** | React 18 | Component model suits the node-based UI |
| **Build** | Vite | Fast HMR, modern ESM, optimized prod build |
| **Styling** | TailwindCSS v3 | Rapid iteration, dark mode native |
| **Animation** | Framer Motion | Spring physics for nodes, staggered reveals |
| **Icons** | Lucide React | Clean, consistent |
| **State** | React `useState` + `useReducer` | Simpler than Redux for this scope |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  Frontend (React + Vite build)               │
│                                                              │
│  ┌─────────────┐   ┌─────────────┐   ┌──────────────────┐   │
│  │ SearchBar   │   │ InsightWeb  │   │ SourcePanel      │   │
│  │ (hero)      │   │ (canvas)    │   │ (live Tavily)    │   │
│  └──────┬──────┘   └──────┬──────┘   └────────┬─────────┘   │
│         │                 │                    │             │
│         └─────────────────┼────────────────────┘             │
│                           │                                  │
│                    ┌──────▼──────┐                          │
│                    │ App State   │                          │
│                    │ (session,   │                          │
│                    │  insights)  │                          │
│                    └──────┬──────┘                          │
└───────────────────────────┼──────────────────────────────────┘
                            │ HTTP POST /research
                            │ WebSocket /ws (streaming)
                            ▼
┌───────────────────────────────────────────────────────────────┐
│                     Backend (FastAPI + Gunicorn)              │
│                     Runs on: t2.micro (1GB RAM)               │
│                                                                │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────┐     │
│  │ /research  │    │ /ws/{id}    │    │ /session/{id}   │     │
│  │ POST       │    │ WebSocket   │    │ GET             │     │
│  └──────┬─────┘    └──────┬──────┘    └─────────────────┘     │
│         │                 │                                   │
│  ┌──────▼─────────────────▼──────┐                           │
│  │       Orchestrator             │                           │
│  │  (manages research pipeline)   │                           │
│  └──────┬─────────────────────────┘                           │
│         │                                                     │
│  ┌──────▼──────┐         ┌──────────────┐                    │
│  │ Tavily      │         │ Groq         │                    │
│  │ Searcher    │         │ Synthesizer  │                    │
│  └──────┬──────┘         └──────┬───────┘                    │
│         │                        │                             │
│         │  sources ──────────────▶│                             │
│         │              (context)  │                             │
│         │                        ▼                             │
│         │              ┌──────────────────┐                    │
│         └─────────────▶│ Response Builder │◀──── User Query   │
│                        │ (stream tokens   │                    │
│                        │  + emit events)  │                    │
│                        └──────────────────┘                    │
└───────────────────────────────────────────────────────────────┘
```

### Request Flow

```
User submits query
       │
       ▼
FastAPI /research endpoint
       │
       ├──▶ Spawns async research task
       │         │
       │         ▼
       │    Tavily Search (parallel)
       │         │
       │         ├──▶ Returns top 5 sources with URLs + snippets
       │         │
       │         ▼
       │    Groq Chat Completion (sources as context)
       │         │
       │         ├──▶ Streams tokens via WebSocket
       │         │
       │         ▼
       │    Emit sources as they're found (live source panel)
       │
       ▼
WebSocket delivers:
  - { type: "source_found", source: { title, url, score } }
  - { type: "token", text: "..." }
  - { type: "complete", insight_id, summary }
```

---

## Data Models

### Backend — Pydantic Models (`models.py`)

```python
class ResearchRequest(BaseModel):
    query: str                      # "What are the latest breakthroughs in..."
    depth: Literal["quick", "deep"] = "quick"

class Source(BaseModel):
    title: str
    url: str
    domain: str
    snippet: str
    score: float                   # 0.0 – 1.0 relevance

class ResearchResponse(BaseModel):
    insight_id: str                # UUID for this session
    status: Literal["searching", "synthesizing", "complete"]
```

### WebSocket Events

```jsonc
// Source surfaces from Tavily
{ "type": "source", "id": 1, "title": "...", "url": "...", "domain": "nature.com", "score": 0.94 }

// Token streams in
{ "type": "token", "text": "In 2024, researchers at..." }

// Insight complete
{ "type": "complete", "insight_id": "abc123" }

// Dive deeper request
{ "type": "dive_deeper", "parent_id": "abc123", "focus": "funding details" }
```

---

## File Structure

```
insight_forge/
├── backend/
│   ├── main.py              # FastAPI app, CORS, routes
│   ├── research.py          # Tavily + Groq integration, orchestrator
│   ├── models.py            # Pydantic schemas
│   ├── requirements.txt
│   ├── .env                 # GROQ_API_KEY, TAVILY_API_KEY
│   ├── gunicorn.conf.py    # Production config (2 workers, memory-safe)
│   └── systemd/             # Service file for EC2 auto-start
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── SearchBar.jsx
│   │   │   ├── InsightCanvas.jsx
│   │   │   ├── SourcePanel.jsx
│   │   │   ├── SynthesisStream.jsx
│   │   │   └── InsightCard.jsx
│   │   ├── hooks/
│   │   │   └── useResearchSocket.js
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js       # Build to ../backend/static (serves from same port)
│   └── tailwind.config.js
│
├── nginx/
│   └── insight_forge.conf  # Reverse proxy: /api/* → gunicorn, / → static
│
├── scripts/
│   └── deploy.sh            # One-shot EC2 setup script
│
└── SPEC.md
```

---

## UI Design Language

### Color Palette — "Deep Ocean"
```
Background:       #0B0F1A  (abyssal dark)
Surface:          #111827  (card backgrounds)
Border:           #1F2937  (subtle separators)
Primary:          #38BDF8  (cyan glow — insight nodes)
Secondary:        #A78BFA  (violet — sources)
Accent:           #34D399  (emerald — confirmations, success)
Text Primary:     #F9FAFB
Text Secondary:   #9CA3AF
Text Muted:       #6B7280
```

### Typography
- **Headings**: Inter (700) — clean, geometric
- **Body**: Inter (400/500) — readable at small sizes
- **Monospace accents** (URLs, scores): JetBrains Mono

### Motion Philosophy
- **Nodes rise from below** — translate-y + opacity, 600ms spring
- **Tokens drop in** — each word fades in with 30ms stagger
- **Sources slide in from right** — staggered, 150ms apart
- **Connections draw themselves** — SVG stroke-dashoffset animation

### Interaction Details
| Element | Hover | Click |
|---------|-------|-------|
| SearchBar | Cyan border glow intensifies | Expands slightly, cursor blinks |
| Source card | Lifts 4px, border brightens | Opens URL in new tab |
| Insight node | Pulses glow ring | Expands to show full context |
| Dive Deeper btn | Bg shifts to violet | Triggers sub-search |

---

## AWS EC2 Deployment (t2.micro)

### Constraints
- **RAM**: 1 GB — only 1 Gunicorn worker (2 causes OOM on Tavily + Groq calls)
- **CPU**: 1 vCPU — fine for single-user demo
- **Disk**: 8 GB EBS — lightweight
- **No database** — all state in-memory (acceptable for demo/single user)

### Architecture
```
User (browser)
    │ HTTPS (port 443 via Nginx)
    ▼
Nginx (reverse proxy, serves static + proxies API)
    │
    ├── /api/*      → gunicorn (127.0.0.1:8000)
    └── /           → backend/static/ (Vite build output)
```

### Ports
- **80/443**: Nginx (public)
- **8000**: Gunicorn (localhost only, not exposed)

### Nginx config: `nginx/insight_forge.conf`
- Serves built React app from `backend/static/`
- Proxies `/api/*` and `/ws` to Gunicorn on port 8000
- Handles WebSocket upgrade for streaming
- Sets security headers (CSP, X-Frame-Options)

### Gunicorn config: `backend/gunicorn.conf.py`
```python
workers = 1          # t2.micro: 1GB RAM, more workers = OOM
worker_class = "uvicorn.workers.UvicornWorker"
timeout = 300       # Groq streaming can take time
keepalive = 65
```

### Systemd service: `backend/systemd/insight_forge.service`
- Auto-restart on crash
- Start on boot
- Logs to journald

---

## Environment Setup

```env
# backend/.env  (not committed to git)
GROQ_API_KEY=gsk_your_groq_key
TAVILY_API_KEY=tvly_your_tavily_key
```

---

## Deployment Steps

### Option A: One-shot deploy script (recommended for t2.micro)

```bash
# On your local machine — run once to set up EC2
./scripts/deploy.sh
```

The script:
1. Creates t2.micro Ubuntu instance (or connects to existing)
2. Installs Python 3.10, Node 18, Nginx
3. Clones repo
4. Installs backend deps + builds frontend
5. Configures Nginx, Gunicorn, systemd
6. Starts the service

### Option B: Manual EC2 setup

```bash
# SSH into your instance
sudo apt update && sudo apt install -y python3.10-venv python3-pip nginx nodejs npm

# Backend
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Frontend build
cd ../frontend
npm install && npm run build

# Move build to backend/static
cp -r dist ../backend/static

# Nginx
sudo cp ../nginx/insight_forge.conf /etc/nginx/sites-available/
sudo ln -s /etc/nginx/sites-available/insight_forge.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Gunicorn (2 ways to run):
# Option 1: Direct
gunicorn -c gunicorn.conf.py main:app

# Option 2: Systemd (persistent, auto-restart)
sudo cp backend/systemd/insight_forge.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable insight_forge
sudo systemctl start insight_forge
```

---

## Installation (Local Dev)

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev

# Open http://localhost:5173
```

---

## What's Special About This UX

1. **No static answers** — everything is alive, streaming, real-time
2. **Sources aren't buried** — they appear side-by-side with synthesis
3. **The canvas makes connections visible** — prior research isn't lost, it compounds
4. **Dive Deeper feels like exploration**, not a reload
5. **Deep Ocean aesthetic** is distinctive — most AI UIs copy ChatGPT; this owns its own identity