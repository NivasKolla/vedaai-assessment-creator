# ⚡ VedaAI — AI Assessment Creator

> A full-stack platform for teachers to create assignments and generate structured, AI-powered question papers in seconds — with real-time progress, difficulty badges, PDF export, and per-section regeneration.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                    FRONTEND  (Next.js 14)                     │
│                                                              │
│  ┌─────────────┐    ┌──────────────┐    ┌────────────────┐  │
│  │ CreatePage  │───▶│ ProcessingPg │───▶│  OutputPage    │  │
│  │ (Zustand)   │    │ (WS Client)  │    │  (PDF Export)  │  │
│  └─────────────┘    └──────┬───────┘    └────────────────┘  │
│         │                  │ WebSocket (reconnect logic)      │
└─────────┼──────────────────┼─────────────────────────────────┘
          │ POST             │
          │ /api/assignments │ ws://backend?jobId=xxx
┌─────────▼──────────────────┼─────────────────────────────────┐
│                   BACKEND  (Express + TypeScript)             │
│                                                              │
│  routes/          queue/            workers/                 │
│  assignments.ts──▶generationQueue──▶generationWorker.ts      │
│         │                                    │               │
│         │           services/                │               │
│  ┌──────▼──────┐  ┌────────────┐  ┌─────────▼──────────┐   │
│  │  wsManager  │  │cacheService│  │    aiService.ts     │   │
│  │ (broadcast) │  │  (Redis)   │  │  (Claude Sonnet 4)  │   │
│  └──────┬──────┘  └────────────┘  └────────────────────┘   │
│         │                                    │               │
│  ┌──────▼──────┐           ┌────────────────▼───────────┐   │
│  │  WebSocket  │           │       MongoDB               │   │
│  │  Server     │           │  models/Assignment.ts       │   │
│  └─────────────┘           └────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
vedaai/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx            # Root layout
│   │   │   └── page.tsx              # Entry point — mounts all views
│   │   ├── store/
│   │   │   └── assessmentStore.ts    # ★ Real Zustand store (devtools)
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts       # ★ WS client + reconnect logic
│   │   │   └── useGenerateAssignment.ts
│   │   ├── components/
│   │   │   ├── Nav.tsx
│   │   │   ├── create/
│   │   │   │   └── CreatePage.tsx    # Assignment form
│   │   │   ├── processing/
│   │   │   │   └── ProcessingPage.tsx# Live WS progress
│   │   │   ├── output/
│   │   │   │   ├── OutputPage.tsx    # Action bar + summary
│   │   │   │   └── ExamPaper.tsx     # Structured paper render
│   │   │   ├── pdf/
│   │   │   │   └── PaperPDFDocument.tsx # ★ @react-pdf/renderer
│   │   │   └── ui/
│   │   │       ├── DifficultyBadge.tsx  # 🟢🟡🔴 badges
│   │   │       └── ProgressRing.tsx
│   │   ├── lib/
│   │   │   ├── api.ts                # Axios API client
│   │   │   ├── promptBuilder.ts      # Structured prompt
│   │   │   └── validation.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── styles/
│   │       └── globals.css
│   ├── next.config.js
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── server.ts                 # Express + WS bootstrap
│   │   ├── config/index.ts
│   │   ├── routes/
│   │   │   └── assignments.ts        # REST endpoints
│   │   ├── queue/
│   │   │   └── generationQueue.ts    # ★ BullMQ queue
│   │   ├── workers/
│   │   │   └── generationWorker.ts   # ★ Separated BullMQ worker
│   │   ├── services/
│   │   │   ├── aiService.ts          # Claude API + prompt builder
│   │   │   ├── cacheService.ts       # ★ Redis (SHA-256 key)
│   │   │   └── wsManager.ts          # ★ WS broadcast manager
│   │   ├── models/
│   │   │   └── Assignment.ts         # Mongoose schema
│   │   └── utils/types.ts
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

---

## Tech Stack

| Layer     | Technology                                         |
|-----------|----------------------------------------------------|
| Frontend  | Next.js 14, TypeScript, React 18                   |
| State     | **Zustand 4** with devtools middleware             |
| Realtime  | **WebSocket** (native `ws`) with reconnect logic   |
| PDF       | **@react-pdf/renderer** (not browser print)        |
| Backend   | Node.js + Express + TypeScript                     |
| AI        | **Anthropic Claude Sonnet 4** (claude-sonnet-4-20250514) |
| Queue     | **BullMQ** (3 concurrent workers, exponential backoff) |
| Cache     | **Redis / IORedis** (SHA-256 keyed, 1hr paper TTL) |
| Database  | **MongoDB** + Mongoose                             |

---

## Quick Start

### Prerequisites
- Node.js 20+
- Docker + Docker Compose
- Anthropic API key

### 1. Clone

```bash
git clone https://github.com/yourname/vedaai-assessment-creator
cd vedaai-assessment-creator
```

### 2. Environment

```bash
# Backend
cp backend/.env.example backend/.env
# → Add ANTHROPIC_API_KEY=sk-ant-...

# Frontend
cp frontend/.env.example frontend/.env.local
```

### 3. Start with Docker Compose

```bash
# Starts MongoDB + Redis
docker-compose up mongo redis -d

# Backend (dev)
cd backend && npm install && npm run dev

# Frontend (dev)
cd frontend && npm install && npm run dev
```

Open **http://localhost:3000**

### 4. Full Docker Deploy

```bash
ANTHROPIC_API_KEY=sk-ant-... docker-compose up --build
```

---

## API Reference

### `POST /api/assignments`
Queue a generation job.

```json
// Request
{
  "title":         "Mid-Term Physics Examination",
  "subject":       "Physics",
  "grade":         "Grade 9–10",
  "totalMarks":    80,
  "difficulty":    "mixed",
  "questionTypes": ["mcq", "short", "long"],
  "sections": [
    { "id": "1", "qtype": "mcq",   "count": 10, "marks": 2,  "difficulty": "easy"   },
    { "id": "2", "qtype": "short", "count": 5,  "marks": 4,  "difficulty": "medium" },
    { "id": "3", "qtype": "long",  "count": 2,  "marks": 10, "difficulty": "hard"   }
  ]
}

// Response 202
{
  "success": true,
  "jobId":   "f47ac10b-...",
  "wsUrl":   "ws://localhost:4000?jobId=f47ac10b-..."
}
```

### `GET /api/assignments/:jobId`
Poll status (Redis-cached 30s).

### `POST /api/assignments/:jobId/regenerate`
Re-queue with same payload → new jobId.

### `DELETE /api/assignments/:jobId`
Delete assignment + invalidate cache.

---

## WebSocket Protocol

```
Connect: ws://localhost:4000?jobId=<jobId>

← { "type": "connected",  "jobId": "..." }
← { "type": "progress",   "jobId": "...", "step": "AI model generating…", "progress": 50 }
← { "type": "complete",   "jobId": "...", "paper": { ... } }
← { "type": "error",      "jobId": "...", "error": "..." }
```

**Reconnect logic** in `useWebSocket.ts`:
- Max 5 retries
- Exponential backoff: 1s → 2s → 4s → 8s → 16s
- Auto-cleanup on component unmount

---

## Data Flow

```
Teacher submits form
        │
        ▼
POST /api/assignments
        │ validate + save to MongoDB (status: queued)
        ▼
BullMQ queue.add(jobId, payload)
        │ returns { jobId, wsUrl }
        ▼
Frontend opens WebSocket(wsUrl)
        │
        ▼
BullMQ Worker picks up job
  ├── broadcast "Checking Redis cache…" (progress: 20%)
  ├── SHA-256 hash of payload → check Redis
  │     ├── HIT  → load from cache, skip AI call
  │     └── MISS → call Claude API
  │                   └── parse + validate JSON
  ├── broadcast "Storing result in MongoDB…" (85%)
  ├── save paper to MongoDB (status: done)
  ├── cache paper in Redis (TTL: 1hr)
  └── broadcast { type: "complete", paper: {...} } (100%)
        │
        ▼
Frontend receives "complete"
  → store.setPaper(paper)
  → setView("output")
  → render ExamPaper component
        │
        ▼
Teacher views paper:
  • Difficulty badges per question (🟢🟡🔴)
  • Download PDF via @react-pdf/renderer
  • Print via window.print()
  • ↺ Regenerate Paper (new job)
  • ↺ Regen button per section
```

---

## Key Implementation Details

### Zustand Store (`assessmentStore.ts`)
```typescript
export const useAssessmentStore = create<AssessmentStore>()(
  devtools(
    (set) => ({
      setField:    (key, val) => set((s) => ({ assignment: { ...s.assignment, [key]: val } })),
      toggleQType: (qtype)   => set((s) => { ... }),
      addSection:  (sec)     => set((s) => { ... }),
      // ...
    }),
    { name: "VedaAI-AssessmentStore" }
  )
);

// Per-component selectors (prevent unnecessary re-renders)
export const useView       = () => useAssessmentStore((s) => s.view);
export const useAssignment = () => useAssessmentStore((s) => s.assignment);
```

### Redis Cache Key Strategy
```typescript
// SHA-256 hash of the full payload — identical assignments reuse cached paper
const hash    = createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 48);
const cacheKey = `paper:${hash}`;
```

### Prompt Engineering
- Exact JSON schema embedded in prompt
- Per-question `difficulty` field (easy/medium/hard)
- Question-type-specific fields (options, matchPairs, answer)
- Explicit "return ONLY JSON" rule
- Robust extraction: find `{...}` range, strip fences, JSON.parse

### PDF Export
Uses `@react-pdf/renderer` (not browser print) via `PDFDownloadLink`:
```tsx
<PDFDownloadLink
  document={<PaperPDFDocument paper={paper} />}
  fileName="exam_paper.pdf"
>
  {({ loading }) => loading ? "Preparing…" : "⬇ Download PDF"}
</PDFDownloadLink>
```

### Difficulty Badges
Three-tier visual system applied per-question:
```
🟢 Easy     → green  background + text
🟡 Moderate → amber  background + text
🔴 Hard     → red    background + text
```
Summary legend in output header shows counts of each tier.

---

## Validation Rules

| Field         | Rule                                              |
|---------------|---------------------------------------------------|
| title         | Non-empty string                                  |
| subject       | One of predefined list                            |
| grade         | One of predefined list                            |
| totalMarks    | Integer > 0                                       |
| questionTypes | At least 1 selected                               |
| sections      | At least 1 section; all counts and marks > 0      |

---

## Bonus Features Implemented

| Feature                   | Implementation                          |
|---------------------------|-----------------------------------------|
| ✅ Real PDF Export         | `@react-pdf/renderer` PDFDownloadLink  |
| ✅ Regenerate full paper   | New BullMQ job, same payload            |
| ✅ Regenerate per section  | Per-section ↺ button on output page    |
| ✅ Difficulty badges       | 🟢🟡🔴 per question + legend           |
| ✅ Redis result cache      | SHA-256 keyed, 1hr TTL, cache-hit flag  |
| ✅ Real-time job progress  | WebSocket progress % + step label      |
| ✅ WS reconnect logic      | 5 retries, exponential backoff          |
| ✅ Structured prompt       | JSON schema in prompt, robust parsing  |
| ✅ Zustand devtools        | Redux DevTools compatible               |
| ✅ Docker Compose          | One-command full-stack deploy           |

---

## License

MIT — Built for VedaAI Hiring Assignment
