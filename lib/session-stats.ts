import {
  type Message,
  type Metrics,
  type SessionTotals,
  type TrendPoint,
  computeCost,
} from "@/lib/chat-types"

export type ExchangeRecord = {
  index: number
  messageId: string
  promptTokens: number
  completionTokens: number
  totalTokens: number
  costUsd: number
  responseTimeMs: number
  tokensPerSecond: number
  queueTimeMs: number
  generationTimeMs: number
  contextTokens: number
}

export type SessionStats = {
  totals: SessionTotals
  trend: TrendPoint[]
  exchanges: ExchangeRecord[]
  lastMetrics: Metrics | null
  sessionStartedAt: number | null
  sessionDurationMs: number
}

function emptyTotals(): SessionTotals {
  return {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    exchanges: 0,
    costUsd: 0,
    promptCostUsd: 0,
    completionCostUsd: 0,
    avgTokensPerSecond: 0,
    avgResponseTimeMs: 0,
    peakTokensPerSecond: 0,
    totalQueueTimeMs: 0,
    avgCostPerExchange: 0,
    avgTokensPerExchange: 0,
    avgQueueTimeMs: 0,
    avgGenerationTimeMs: 0,
    totalGenerationTimeMs: 0,
    latestContextTokens: 0,
  }
}

export function computeSessionStats(
  messages: Message[],
  now = Date.now(),
): SessionStats {
  const totals = emptyTotals()
  const trend: TrendPoint[] = []
  const exchanges: ExchangeRecord[] = []

  let cumulativeCost = 0
  let cumulativeTokens = 0
  let tpsSum = 0
  let timeSum = 0
  let queueSum = 0
  let generationSum = 0
  let exchangeIndex = 0
  let sessionStartedAt: number | null = null
  let lastMetrics: Metrics | null = null

  for (const message of messages) {
    if (message.createdAt != null) {
      sessionStartedAt =
        sessionStartedAt == null
          ? message.createdAt
          : Math.min(sessionStartedAt, message.createdAt)
    }

    if (message.role !== "assistant" || !message.usage) continue

    exchangeIndex += 1
    const cost = computeCost(
      message.usage.prompt_tokens,
      message.usage.completion_tokens,
    )
    const metrics = message.metrics

    totals.promptTokens += message.usage.prompt_tokens
    totals.completionTokens += message.usage.completion_tokens
    totals.totalTokens += message.usage.total_tokens
    totals.exchanges += 1
    totals.promptCostUsd += cost.promptCostUsd
    totals.completionCostUsd += cost.completionCostUsd
    totals.costUsd += cost.totalCostUsd
    totals.latestContextTokens = message.usage.prompt_tokens

    cumulativeCost += cost.totalCostUsd
    cumulativeTokens += message.usage.total_tokens

    const responseTimeMs = metrics?.responseTimeMs ?? 0
    const tokensPerSecond = metrics?.tokensPerSecond ?? 0
    const queueTimeMs = metrics?.queueTimeMs ?? 0
    const generationTimeMs = metrics?.generationTimeMs ?? 0

    if (metrics) {
      tpsSum += tokensPerSecond
      timeSum += responseTimeMs
      queueSum += queueTimeMs
      generationSum += generationTimeMs
      totals.peakTokensPerSecond = Math.max(
        totals.peakTokensPerSecond,
        tokensPerSecond,
      )
      totals.totalQueueTimeMs += queueTimeMs
      totals.totalGenerationTimeMs += generationTimeMs
      lastMetrics = metrics
    }

    const record: ExchangeRecord = {
      index: exchangeIndex,
      messageId: message.id,
      promptTokens: message.usage.prompt_tokens,
      completionTokens: message.usage.completion_tokens,
      totalTokens: message.usage.total_tokens,
      costUsd: cost.totalCostUsd,
      responseTimeMs,
      tokensPerSecond,
      queueTimeMs,
      generationTimeMs,
      contextTokens: message.usage.prompt_tokens,
    }
    exchanges.push(record)

    trend.push({
      index: exchangeIndex,
      label: `#${exchangeIndex}`,
      promptTokens: message.usage.prompt_tokens,
      completionTokens: message.usage.completion_tokens,
      totalTokens: message.usage.total_tokens,
      tokensPerSecond,
      responseTimeMs,
      costUsd: cost.totalCostUsd,
      cumulativeCostUsd: cumulativeCost,
      cumulativeTokens,
    })
  }

  if (totals.exchanges > 0) {
    totals.avgTokensPerSecond = Math.round((tpsSum / totals.exchanges) * 10) / 10
    totals.avgResponseTimeMs = Math.round(timeSum / totals.exchanges)
    totals.avgQueueTimeMs = Math.round(queueSum / totals.exchanges)
    totals.avgGenerationTimeMs = Math.round(generationSum / totals.exchanges)
    totals.avgCostPerExchange = totals.costUsd / totals.exchanges
    totals.avgTokensPerExchange = Math.round(
      totals.totalTokens / totals.exchanges,
    )
  }

  const sessionDurationMs =
    sessionStartedAt != null ? Math.max(0, now - sessionStartedAt) : 0

  return {
    totals,
    trend,
    exchanges,
    lastMetrics,
    sessionStartedAt,
    sessionDurationMs,
  }
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remSeconds = seconds % 60
  if (minutes < 60) {
    return remSeconds > 0 ? `${minutes}m ${remSeconds}s` : `${minutes}m`
  }
  const hours = Math.floor(minutes / 60)
  const remMinutes = minutes % 60
  return remMinutes > 0 ? `${hours}h ${remMinutes}m` : `${hours}h`
}
