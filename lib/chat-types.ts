// Groq returns rich timing data alongside token counts. We capture all of it
// so the UI can report real model performance, not just token totals.
export type Usage = {
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  // Groq timing fields (seconds). Optional because not every payload has them.
  prompt_time?: number
  completion_time?: number
  total_time?: number
  queue_time?: number
}

export type Metrics = {
  model: string
  // Wall-clock round trip measured on the server (ms).
  responseTimeMs: number
  // Pure generation throughput reported by Groq (completion tokens / sec).
  tokensPerSecond: number
  // Time the request waited in Groq's queue before generating (ms).
  queueTimeMs: number
  // Groq-reported prompt processing time (ms).
  promptTimeMs: number
  // Groq-reported completion generation time (ms).
  generationTimeMs: number
  // Estimated USD cost for this single response.
  costUsd: number
}

export type Message = {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt?: number
  // Present only on assistant messages
  usage?: Usage
  metrics?: Metrics
}

export type SessionTotals = {
  promptTokens: number
  completionTokens: number
  totalTokens: number
  exchanges: number
  // Accumulated estimated spend across the whole session (USD).
  costUsd: number
  promptCostUsd: number
  completionCostUsd: number
  // Performance aggregates across the session.
  avgTokensPerSecond: number
  avgResponseTimeMs: number
  peakTokensPerSecond: number
  totalQueueTimeMs: number
  totalGenerationTimeMs: number
  avgCostPerExchange: number
  avgTokensPerExchange: number
  avgQueueTimeMs: number
  avgGenerationTimeMs: number
  // Prompt tokens sent on the most recent request (grows with conversation).
  latestContextTokens: number
}

// A single point in the per-response trend used by the charts.
export type TrendPoint = {
  index: number
  label: string
  promptTokens: number
  completionTokens: number
  totalTokens: number
  tokensPerSecond: number
  responseTimeMs: number
  costUsd: number
  cumulativeCostUsd: number
  cumulativeTokens: number
}

// Published Groq pricing for the Llama 3 model this app uses, in USD per
// 1M tokens. Costs shown in the UI are estimates based on these rates.
// Source: https://groq.com/pricing  (llama-3.1-8b-instant)
export const PRICING = {
  model: "llama-3.1-8b-instant",
  inputPerMillion: 0.05,
  outputPerMillion: 0.08,
} as const

export function computeCost(promptTokens: number, completionTokens: number) {
  const promptCostUsd = (promptTokens / 1_000_000) * PRICING.inputPerMillion
  const completionCostUsd =
    (completionTokens / 1_000_000) * PRICING.outputPerMillion
  return {
    promptCostUsd,
    completionCostUsd,
    totalCostUsd: promptCostUsd + completionCostUsd,
  }
}

// Format very small dollar amounts without rounding to "$0.00".
export function formatUsd(value: number): string {
  if (value === 0) return "$0.00"
  if (value < 0.01) return `$${value.toFixed(6)}`
  if (value < 1) return `$${value.toFixed(4)}`
  return `$${value.toFixed(2)}`
}

export const STORAGE_KEY = "groq-chat-session-v1"
