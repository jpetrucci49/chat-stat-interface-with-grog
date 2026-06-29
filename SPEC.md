# Chat Interface with Stats — Product Specification

> **Audience:** AI coding agents building, extending, or debugging this application.  
> **Goal:** Give full context on *what* to build and *why*, so work stays aligned with the client's intent.

---

## 1. Purpose

Build a **chat interface** backed by an LLM where the primary differentiator is **transparent observability**. The client wants to understand what happens under the hood during a conversation:

- How many **tokens** are consumed (input vs output)
- How **costs accumulate** over a session
- What the model's **performance** looks like (latency, throughput, queue time)
- How **context grows** as the conversation gets longer

The app is not just a chatbot — it is a **cost- and performance-aware chat experience** with analytics surfaced in real time.

---

## 2. User Story

> As a client evaluating or using an LLM integration, I want to chat with a model and see detailed usage statistics for every response and for the whole session, so I can understand token consumption, estimated spend, and model performance without reading raw API logs.

---

## 3. Core Requirements

### 3.1 Chat

- Users can send messages and receive assistant replies in a familiar chat UI.
- Conversation history is included in each API request (multi-turn context).
- A **New chat** action clears the session and resets analytics.
- Errors from the API are shown inline (missing key, invalid key, provider errors).

### 3.2 Token Tracking

Track and display, per assistant response and cumulatively for the session:

| Metric | Scope |
|--------|--------|
| Prompt (input) tokens | Per response + session total |
| Completion (output) tokens | Per response + session total |
| Total tokens | Per response + session total |
| Prompt / completion split | Visual ratio bar + per-message badges |

### 3.3 Cost Tracking

- Estimate USD cost using published per-model pricing (input and output priced separately).
- Show session total, input vs output cost breakdown, and cost per response.
- Show **cost accumulation over time** (cumulative cost chart across responses).
- Format small dollar amounts precisely (do not round sub-cent values to `$0.00`).

### 3.4 Performance Tracking

Capture and display real model performance, not just token totals:

| Metric | Description |
|--------|-------------|
| Response time | End-to-end wall-clock round trip (server-measured, ms) |
| Generation time | Groq-reported completion phase duration (ms) |
| Queue time | Time waiting in provider queue before generation (ms) |
| Tokens / second | Completion tokens ÷ generation time |
| Avg / peak throughput | Session aggregates |
| Latency trends | Per-response charts when multiple exchanges exist |

### 3.5 Session Analytics (Sidebar)

A dedicated **Session Analytics** sidebar organizes metrics into meaningful sections:

1. **Session Overview** — duration, avg cost/tokens per response, latest context size
2. **Estimated Cost** — session total, input/output split, cost accumulation chart
3. **Token Usage** — totals, prompt/completion split, per-response stacked bar chart, cumulative growth line chart
4. **Model Performance** — throughput, latency averages, throughput bar chart, latency comparison chart
5. **Exchange Log** — tabular history of every response (tokens in/out, cost, time, tok/s)
6. **Last Response** — snapshot of the most recent assistant reply metrics

Charts should render from the **first response** where applicable (not only after 2+ exchanges). Multi-point trend charts (cumulative growth, latency comparison) require 2+ responses.

### 3.6 Per-Message Metrics

Each assistant message shows compact inline badges:

- Input tokens (`in`)
- Output tokens (`out`)
- Response time
- Generation time
- Tokens/sec
- Estimated cost

---

## 4. LLM Provider

| Setting | Value |
|---------|--------|
| Provider | [Groq](https://groq.com) |
| Model | `llama-3.1-8b-instant` |
| API | OpenAI-compatible chat completions (`POST /v1/chat/completions`) |
| Auth | `GROQ_API_KEY` env var (keys start with `gsk_`) |
| System prompt | Helpful, concise assistant powered by Llama 3 on Groq |

### Pricing (estimates)

Source: [Groq pricing](https://groq.com/pricing) for `llama-3.1-8b-instant`

| | Rate |
|--|------|
| Input | $0.05 / 1M tokens |
| Output | $0.08 / 1M tokens |

Costs shown in the UI are **estimates** based on these rates, not live billing data.

### Groq-specific timing fields

Groq returns timing in the `usage` object (seconds). Capture and convert to milliseconds:

- `prompt_time` → prompt processing time
- `completion_time` → generation time (preferred for throughput calculation)
- `queue_time` → queue wait (also check `x_groq.usage.queue_time`)
- `total_time` → total provider-reported time

Throughput = `completion_tokens / completion_time` (fall back to wall-clock if missing).

---

## 5. Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4, shadcn/ui components |
| Charts | Recharts via `components/ui/chart.tsx` |
| Icons | lucide-react |
| Package manager | pnpm (lockfile present; npm also works) |
| Node | >= 20.9.0 required by Next.js 16 |

---

## 6. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Browser                                                     │
│  ┌──────────────────────┐  ┌──────────────────────────────┐ │
│  │  Chat (main panel)   │  │  StatsSidebar                │ │
│  │  - MessageList       │  │  - charts, tables, aggregates│ │
│  │  - MessageInput      │  │  - driven by SessionStats    │ │
│  └──────────┬───────────┘  └──────────────▲───────────────┘ │
│             │                             │                  │
│             │  POST /api/chat             │ computeSessionStats│
│             ▼                             │ (client-side)    │
│  ┌──────────────────────┐  messages[] ───┘                  │
│  │  localStorage        │                                    │
│  │  (session persist)   │                                    │
│  └──────────────────────┘                                    │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────┐
│  Next.js API Route: app/api/chat/route.ts                   │
│  - Validates GROQ_API_KEY                                   │
│  - Proxies to Groq API                                      │
│  - Measures wall-clock response time                        │
│  - Extracts usage + timing from Groq response               │
│  - Computes per-response cost + metrics                     │
│  - Returns { content, usage, metrics }                      │
└─────────────────────────────────────────────────────────────┘
```

### Design decisions

- **API key stays server-side** — never exposed to the browser.
- **Stats computed client-side** from persisted messages — aggregates stay correct after page refresh without a separate analytics backend.
- **Usage/metrics stored on assistant messages** — each response is self-contained; session totals are derived, not stored separately.
- **Single source of truth for cost math** — `computeCost()` in `lib/chat-types.ts`.

---

## 7. Data Model

### Message (`lib/chat-types.ts`)

```ts
{
  id: string
  role: "user" | "assistant"
  content: string
  createdAt?: number          // epoch ms; used for session duration
  usage?: Usage               // assistant only; from Groq
  metrics?: Metrics           // assistant only; computed server-side
}
```

### Usage (from Groq)

```ts
{
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  prompt_time?: number        // seconds
  completion_time?: number
  total_time?: number
  queue_time?: number
}
```

### Metrics (computed in API route)

```ts
{
  model: string
  responseTimeMs: number
  tokensPerSecond: number
  queueTimeMs: number
  promptTimeMs: number
  generationTimeMs: number
  costUsd: number
}
```

### SessionStats (`lib/session-stats.ts`)

Derived entirely from `messages[]`:

- `totals` — `SessionTotals` (all session aggregates)
- `trend` — `TrendPoint[]` (per-response series for charts)
- `exchanges` — `ExchangeRecord[]` (rows for exchange log table)
- `lastMetrics` — metrics from the most recent assistant message
- `sessionStartedAt` / `sessionDurationMs` — from earliest `createdAt`

---

## 8. API Contract

### `POST /api/chat`

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "Hello" },
    { "role": "assistant", "content": "Hi!" },
    { "role": "user", "content": "Tell me a joke" }
  ]
}
```

**Success response (200):**
```json
{
  "content": "Why did the chicken...",
  "usage": {
    "prompt_tokens": 42,
    "completion_tokens": 18,
    "total_tokens": 60,
    "prompt_time": 0.01,
    "completion_time": 0.05,
    "queue_time": 0.002
  },
  "metrics": {
    "model": "llama-3.1-8b-instant",
    "responseTimeMs": 312,
    "tokensPerSecond": 360.0,
    "queueTimeMs": 2,
    "promptTimeMs": 10,
    "generationTimeMs": 50,
    "costUsd": 0.00000354
  }
}
```

**Error responses:** 400 (bad body), 401 (invalid key format), 500 (missing key), 502 (network), or passthrough Groq status.

---

## 9. Persistence

| Key | Value |
|-----|--------|
| Storage | `localStorage` |
| Key | `groq-chat-session-v1` (`STORAGE_KEY` in `lib/chat-types.ts`) |
| Contents | Serialized `Message[]` including usage and metrics |

On mount, hydrate messages from storage. On every change (after hydration), persist. **New chat** clears storage.

Session analytics are **recomputed** from stored messages — no separate analytics persistence needed.

---

## 10. UI Layout

```
┌────────────────────────────────────────────────────────────────┐
│  Header: title · New chat button                               │
├────────────────────────────────────┬───────────────────────────┤
│                                    │                           │
│  Message list (scrollable)         │  Session Analytics        │
│  - user / assistant bubbles        │  (sidebar, scrollable)    │
│  - per-message metric badges       │                           │
│                                    │  md+: fixed right panel   │
│                                    │  sm: stacks below chat    │
├────────────────────────────────────┤                           │
│  Message input                     │                           │
└────────────────────────────────────┴───────────────────────────┘
```

- Responsive: side-by-side on `md+`, stacked on mobile.
- Sidebar width: ~26rem on desktop.
- Use existing design tokens (`bg-sidebar`, `chart-1`…`chart-5`, muted foreground, etc.).

---

## 11. File Structure

```
app/
  api/chat/route.ts      # Groq proxy + metrics extraction
  page.tsx               # Renders <Chat />
  layout.tsx             # Root layout
  globals.css            # Theme tokens

components/
  chat.tsx               # Main orchestrator (state, fetch, persistence)
  message-list.tsx       # Message bubbles + inline badges
  message-input.tsx      # Textarea + send
  stats-sidebar.tsx      # All session analytics UI
  ui/                    # shadcn primitives (button, card, chart)

lib/
  chat-types.ts          # Types, pricing, computeCost, formatUsd
  session-stats.ts       # computeSessionStats, formatDuration
  utils.ts               # cn() helper
```

When adding features, prefer extending `session-stats.ts` for new aggregates and `stats-sidebar.tsx` for new displays — keep `chat.tsx` thin.

---

## 12. Environment Setup

```bash
# .env.development.local
GROQ_API_KEY=gsk_...
```

Obtain a free key at https://console.groq.com/keys

```bash
pnpm install   # or npm install
pnpm dev       # or npm run dev
```

---

## 13. Non-Goals (Out of Scope)

Do **not** implement unless explicitly requested:

- User authentication or multi-user sessions
- Database / server-side conversation storage
- Streaming responses (current implementation is non-streaming)
- Model switching in the UI
- Real billing integration (estimates only)
- Export / download of analytics
- Admin dashboard

---

## 14. Quality Bar for Agents

When modifying this app:

1. **Every assistant response must carry `usage` and `metrics`** — the sidebar and badges depend on them.
2. **Session totals must be derivable from messages** — do not store redundant aggregate state that can drift.
3. **Costs must use `computeCost()`** — never duplicate pricing logic.
4. **Preserve refresh safety** — stats must remain accurate after reload via localStorage hydration.
5. **Latency charts must not double-count** — queue time and generation time are components of response time; do not stack queue + full response time.
6. **Handle missing Groq timing fields gracefully** — fall back to 0 or wall-clock where documented.
7. **Keep the sidebar organized** — group metrics by concern (cost, tokens, performance, history) with clear section labels.
8. **Match existing visual language** — shadcn cards, mono tabular numbers, compact charts, muted hints.

---

## 15. Success Criteria

The app meets the spec when a user can:

1. Chat with Llama 3 via Groq in a clean interface.
2. See token usage (input/output) on every assistant reply.
3. Watch estimated session cost grow response by response.
4. Understand model performance (speed, latency, queue time) at a glance.
5. Review a full exchange log and trend charts for the session.
6. Refresh the page without losing conversation or analytics.
7. Start a new session and reset all tracked data.
