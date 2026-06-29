"use client"

import {
  Activity,
  ArrowDownToLine,
  ArrowUpFromLine,
  Clock,
  Coins,
  Gauge,
  History,
  Hourglass,
  Layers,
  Timer,
  TrendingUp,
  Zap,
} from "lucide-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { PRICING, formatUsd } from "@/lib/chat-types"
import {
  type SessionStats,
  formatDuration,
} from "@/lib/session-stats"

function StatRow({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="text-foreground">{icon}</span>
        {label}
      </div>
      <div className="text-right">
        <span className="font-mono text-sm font-medium tabular-nums">
          {value}
        </span>
        {hint && (
          <p className="font-mono text-[10px] text-muted-foreground/70">
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}

function SectionTitle({
  icon,
  children,
}: {
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      <span className="text-muted-foreground">{icon}</span>
      {children}
    </h3>
  )
}

const costChartConfig = {
  cumulativeCostUsd: {
    label: "Cumulative cost",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

const tokenChartConfig = {
  cumulativeTokens: {
    label: "Total tokens",
    color: "var(--chart-1)",
  },
  promptTokens: {
    label: "Prompt",
    color: "var(--chart-2)",
  },
  completionTokens: {
    label: "Completion",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig

const tpsChartConfig = {
  tokensPerSecond: {
    label: "Tokens / sec",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

const latencyChartConfig = {
  responseTimeMs: {
    label: "Response",
    color: "var(--chart-4)",
  },
  generationTimeMs: {
    label: "Generation",
    color: "var(--chart-2)",
  },
  queueTimeMs: {
    label: "Queue",
    color: "var(--chart-5)",
  },
} satisfies ChartConfig

export function StatsSidebar({ stats }: { stats: SessionStats }) {
  const { totals, trend, exchanges, lastMetrics, sessionDurationMs } = stats
  const hasData = totals.exchanges > 0
  const promptShare = totals.totalTokens
    ? Math.round((totals.promptTokens / totals.totalTokens) * 100)
    : 0

  const latencyTrend = trend.map((point) => {
    const exchange = exchanges[point.index - 1]
    return {
      ...point,
      queueTimeMs: exchange?.queueTimeMs ?? 0,
      generationTimeMs: exchange?.generationTimeMs ?? 0,
    }
  })

  return (
    <aside className="flex w-full flex-col gap-6 overflow-y-auto border-border bg-sidebar p-5 md:h-dvh md:w-[26rem] md:border-l">
      <div>
        <h2 className="text-sm font-semibold">Session Analytics</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {hasData
            ? `${totals.exchanges} ${
                totals.exchanges === 1 ? "response" : "responses"
              } · ${PRICING.model}`
            : `No data yet · ${PRICING.model}`}
        </p>
      </div>

      {!hasData && (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-5 text-center">
          <Activity className="mx-auto size-8 text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium">Waiting for first response</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Send a message to start tracking tokens, estimated cost, and model
            performance for this session.
          </p>
        </div>
      )}

      {hasData && (
        <section className="flex flex-col gap-3">
          <SectionTitle icon={<Timer className="size-3.5" />}>
            Session Overview
          </SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-[11px] text-muted-foreground">Duration</p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                {formatDuration(sessionDurationMs)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-[11px] text-muted-foreground">Avg / response</p>
              <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
                {formatUsd(totals.avgCostPerExchange)}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <StatRow
              icon={<Activity className="size-4" />}
              label="Avg tokens / response"
              value={totals.avgTokensPerExchange.toLocaleString()}
            />
            <StatRow
              icon={<Layers className="size-4" />}
              label="Latest context size"
              value={`${totals.latestContextTokens.toLocaleString()} tok`}
              hint="Prompt tokens on last request"
            />
          </div>
        </section>
      )}

      {/* Cost */}
      <section className="flex flex-col gap-3">
        <SectionTitle icon={<Coins className="size-3.5" />}>
          Estimated Cost
        </SectionTitle>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Session total
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
            {formatUsd(totals.costUsd)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground/70">
            {`Est. at $${PRICING.inputPerMillion}/1M in · $${PRICING.outputPerMillion}/1M out`}
          </p>
        </div>
        {hasData && (
          <div className="flex flex-col gap-2">
            <StatRow
              icon={<ArrowUpFromLine className="size-4" />}
              label="Input cost"
              value={formatUsd(totals.promptCostUsd)}
            />
            <StatRow
              icon={<ArrowDownToLine className="size-4" />}
              label="Output cost"
              value={formatUsd(totals.completionCostUsd)}
            />
          </div>
        )}

        {trend.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Cost accumulation
            </p>
            <ChartContainer
              config={costChartConfig}
              className="aspect-[16/9] w-full"
            >
              <AreaChart
                data={trend}
                margin={{ left: 4, right: 4, top: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={10}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => formatUsd(Number(value))}
                    />
                  }
                />
                <Area
                  dataKey="cumulativeCostUsd"
                  type="monotone"
                  stroke="var(--color-cumulativeCostUsd)"
                  fill="var(--color-cumulativeCostUsd)"
                  fillOpacity={0.15}
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </div>
        )}
      </section>

      {/* Tokens */}
      <section className="flex flex-col gap-3">
        <SectionTitle icon={<Activity className="size-3.5" />}>
          Token Usage
        </SectionTitle>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Total tokens
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tabular-nums">
            {totals.totalTokens.toLocaleString()}
          </p>
          {hasData && (
            <>
              <div
                className="mt-3 flex h-2 overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label={`Prompt tokens ${promptShare}%, completion tokens ${
                  100 - promptShare
                }%`}
              >
                <div
                  className="bg-chart-1"
                  style={{ width: `${promptShare}%` }}
                />
                <div
                  className="bg-chart-2"
                  style={{ width: `${100 - promptShare}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
                <span>{`Prompt ${promptShare}%`}</span>
                <span>{`Completion ${100 - promptShare}%`}</span>
              </div>
            </>
          )}
        </div>
        {hasData && (
          <div className="flex flex-col gap-2">
            <StatRow
              icon={<ArrowUpFromLine className="size-4" />}
              label="Prompt tokens"
              value={totals.promptTokens.toLocaleString()}
            />
            <StatRow
              icon={<ArrowDownToLine className="size-4" />}
              label="Completion tokens"
              value={totals.completionTokens.toLocaleString()}
            />
          </div>
        )}

        {trend.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Tokens per response
            </p>
            <ChartContainer
              config={tokenChartConfig}
              className="aspect-[16/9] w-full"
            >
              <BarChart
                data={trend}
                margin={{ left: 4, right: 4, top: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={10}
                />
                <YAxis hide />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="promptTokens"
                  stackId="tokens"
                  fill="var(--color-promptTokens)"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="completionTokens"
                  stackId="tokens"
                  fill="var(--color-completionTokens)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>
        )}

        {trend.length > 1 && (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Cumulative token growth
            </p>
            <ChartContainer
              config={tokenChartConfig}
              className="aspect-[16/9] w-full"
            >
              <LineChart
                data={trend}
                margin={{ left: 4, right: 4, top: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={10}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line
                  dataKey="cumulativeTokens"
                  type="monotone"
                  stroke="var(--color-cumulativeTokens)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ChartContainer>
          </div>
        )}
      </section>

      {/* Performance */}
      <section className="flex flex-col gap-3">
        <SectionTitle icon={<TrendingUp className="size-3.5" />}>
          Model Performance
        </SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-[11px] text-muted-foreground">Avg throughput</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
              {hasData ? totals.avgTokensPerSecond : "—"}
              <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                tok/s
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-[11px] text-muted-foreground">Peak throughput</p>
            <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums">
              {hasData ? totals.peakTokensPerSecond : "—"}
              <span className="ml-1 text-[10px] font-normal text-muted-foreground">
                tok/s
              </span>
            </p>
          </div>
        </div>
        {hasData && (
          <div className="flex flex-col gap-2">
            <StatRow
              icon={<Clock className="size-4" />}
              label="Avg response time"
              value={`${totals.avgResponseTimeMs} ms`}
              hint="End-to-end round trip"
            />
            <StatRow
              icon={<Gauge className="size-4" />}
              label="Avg generation time"
              value={`${totals.avgGenerationTimeMs} ms`}
              hint="Groq-reported completion phase"
            />
            <StatRow
              icon={<Hourglass className="size-4" />}
              label="Avg queue time"
              value={`${totals.avgQueueTimeMs} ms`}
            />
          </div>
        )}

        {trend.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Throughput per response
            </p>
            <ChartContainer
              config={tpsChartConfig}
              className="aspect-[16/9] w-full"
            >
              <BarChart
                data={trend}
                margin={{ left: 4, right: 4, top: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={10}
                />
                <YAxis hide />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => `${value} tok/s`}
                    />
                  }
                />
                <Bar
                  dataKey="tokensPerSecond"
                  fill="var(--color-tokensPerSecond)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>
        )}

        {latencyTrend.length > 1 && (
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[11px] font-medium text-muted-foreground">
              Latency per response
            </p>
            <ChartContainer
              config={latencyChartConfig}
              className="aspect-[16/9] w-full"
            >
              <BarChart
                data={latencyTrend}
                margin={{ left: 4, right: 4, top: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  fontSize={10}
                />
                <YAxis hide />
                <ChartTooltip
                  content={
                    <ChartTooltipContent formatter={(value) => `${value} ms`} />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="queueTimeMs"
                  fill="var(--color-queueTimeMs)"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  dataKey="generationTimeMs"
                  fill="var(--color-generationTimeMs)"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  dataKey="responseTimeMs"
                  fill="var(--color-responseTimeMs)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </div>
        )}
      </section>

      {/* Exchange log */}
      {exchanges.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle icon={<History className="size-3.5" />}>
            Exchange Log
          </SectionTitle>
          <div className="overflow-hidden rounded-xl border border-border">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground">
                    <th className="px-2.5 py-2 font-medium">#</th>
                    <th className="px-2.5 py-2 font-medium">Tokens</th>
                    <th className="px-2.5 py-2 font-medium">Cost</th>
                    <th className="px-2.5 py-2 font-medium">Time</th>
                    <th className="px-2.5 py-2 font-medium">tok/s</th>
                  </tr>
                </thead>
                <tbody>
                  {exchanges.map((row) => (
                    <tr
                      key={row.messageId}
                      className="border-b border-border/60 last:border-0"
                    >
                      <td className="px-2.5 py-2 font-mono tabular-nums">
                        {row.index}
                      </td>
                      <td className="px-2.5 py-2 font-mono tabular-nums">
                        <span className="text-muted-foreground">
                          {row.promptTokens}
                        </span>
                        <span className="text-muted-foreground/50"> / </span>
                        <span>{row.completionTokens}</span>
                      </td>
                      <td className="px-2.5 py-2 font-mono tabular-nums">
                        {formatUsd(row.costUsd)}
                      </td>
                      <td className="px-2.5 py-2 font-mono tabular-nums">
                        {row.responseTimeMs}ms
                      </td>
                      <td className="px-2.5 py-2 font-mono tabular-nums">
                        {row.tokensPerSecond}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t border-border bg-muted/20 px-2.5 py-1.5 text-[10px] text-muted-foreground">
              Tokens shown as prompt / completion
            </p>
          </div>
        </section>
      )}

      {/* Last response */}
      <section className="flex flex-col gap-3">
        <SectionTitle icon={<Zap className="size-3.5" />}>
          Last Response
        </SectionTitle>
        <div className="flex flex-col gap-2">
          <StatRow
            icon={<Activity className="size-4" />}
            label="Model"
            value={lastMetrics?.model ?? "—"}
          />
          <StatRow
            icon={<Gauge className="size-4" />}
            label="Response time"
            value={lastMetrics ? `${lastMetrics.responseTimeMs} ms` : "—"}
          />
          <StatRow
            icon={<Clock className="size-4" />}
            label="Generation time"
            value={
              lastMetrics && lastMetrics.generationTimeMs > 0
                ? `${lastMetrics.generationTimeMs} ms`
                : "—"
            }
          />
          <StatRow
            icon={<Hourglass className="size-4" />}
            label="Queue time"
            value={
              lastMetrics && lastMetrics.queueTimeMs > 0
                ? `${lastMetrics.queueTimeMs} ms`
                : "—"
            }
          />
          <StatRow
            icon={<Zap className="size-4" />}
            label="Tokens / sec"
            value={lastMetrics ? `${lastMetrics.tokensPerSecond}` : "—"}
          />
          <StatRow
            icon={<Coins className="size-4" />}
            label="Cost"
            value={lastMetrics ? formatUsd(lastMetrics.costUsd) : "—"}
          />
        </div>
      </section>
    </aside>
  )
}
