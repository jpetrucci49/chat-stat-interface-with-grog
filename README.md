# Chat Interface with Stats

A Next.js chat application powered by [Groq](https://groq.com) (Llama 3) with real-time token usage, session cost estimates, and model performance analytics.

Chat on the left, session analytics on the right — every response shows how many tokens were used, what it likely cost, and how fast the model responded.

## Prerequisites

- **Node.js** >= 20.9.0 (required by Next.js 16)
- A free [Groq API key](https://console.groq.com/keys) (keys start with `gsk_`)

## Installation

1. Clone the repository using **HTTPS** (not SSH):

   ```bash
   git clone https://github.com/jpetrucci49/chat-stat-interface-with-grog.git
   cd chat-stat-interface-with-grog
   ```

   > Use HTTPS for all Git operations (`clone`, `pull`, `push`). SSH keys are not accepted for this repository. When prompted, sign in with your GitHub credentials or a [personal access token](https://github.com/settings/tokens).

2. Install dependencies:

   ```bash
   npm install
   # or
   pnpm install
   ```

3. Create a local environment file in the project root:

   ```bash
   touch .env.development.local
   ```

4. Add your Groq API key to `.env.development.local`. This variable is **required** — the app will not work without it:

   ```env
   GROQ_API_KEY=gsk_your_key_here
   ```

   > **Note:** `.env.development.local` is gitignored and must never be committed. Obtain a key at https://console.groq.com/keys

## Startup

### Development

```bash
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser (Next.js will use another port if 3000 is busy).

### Production build

```bash
npm run build
npm start
```

## Using the application

### Chat

1. Type a message in the input at the bottom and press **Enter** or click the send button.
2. The assistant reply appears in the message list.
3. Each assistant message shows inline metrics: input/output tokens, response time, generation time, throughput (tok/s), and estimated cost.

### Session analytics (sidebar)

The right-hand **Session Analytics** panel updates after every response:

| Section | What it shows |
|---------|----------------|
| **Session Overview** | Duration, average cost/tokens per response, latest context size |
| **Estimated Cost** | Session total, input vs output cost, cost accumulation chart |
| **Token Usage** | Totals, prompt/completion split, per-response and cumulative charts |
| **Model Performance** | Throughput, latency, queue time, trend charts |
| **Exchange Log** | Table of every response with tokens, cost, time, and tok/s |
| **Last Response** | Snapshot of the most recent reply's metrics |

### New chat

Click **New chat** in the header to clear the conversation and reset all session statistics. Conversation history is stored in your browser's `localStorage` and survives page refreshes until you start a new chat.

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `GROQ_API_KEY is not configured` | Create `.env.development.local` with `GROQ_API_KEY=gsk_...` and restart the dev server |
| Key doesn't look like a Groq key | Groq keys start with `gsk_`. Create one at https://console.groq.com/keys |
| Stats empty after refresh | Send at least one message; stats are derived from stored conversation history |

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router)
- [React 19](https://react.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Groq API](https://groq.com) — `llama-3.1-8b-instant`
- [Recharts](https://recharts.org) for analytics charts

## Further reading

See [SPEC.md](./SPEC.md) for the full product specification, data model, and architecture.
