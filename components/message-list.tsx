"use client"

import { useEffect, useRef } from "react"
import { Bot, User, Zap } from "lucide-react"
import { type Message, formatUsd } from "@/lib/chat-types"
import { cn } from "@/lib/utils"

function MetricBadge({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
      <span className="text-muted-foreground/70">{label}</span>
      <span className="text-foreground">{value}</span>
    </span>
  )
}

export function MessageList({
  messages,
  isLoading,
}: {
  messages: Message[]
  isLoading: boolean
}) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Zap className="size-6" />
        </div>
        <div>
          <p className="text-balance text-lg font-medium">
            Chat with Llama 3 on Groq
          </p>
          <p className="mt-1 text-pretty text-sm text-muted-foreground">
            Ask anything. Token usage and response metrics are tracked in the
            sidebar across your whole session.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-6">
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn(
            "flex gap-3",
            m.role === "user" ? "flex-row-reverse" : "flex-row",
          )}
        >
          <div
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              m.role === "user"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground",
            )}
            aria-hidden="true"
          >
            {m.role === "user" ? (
              <User className="size-4" />
            ) : (
              <Bot className="size-4" />
            )}
          </div>

          <div
            className={cn(
              "flex max-w-[80%] flex-col gap-2",
              m.role === "user" ? "items-end" : "items-start",
            )}
          >
            <div
              className={cn(
                "whitespace-pre-wrap rounded-xl px-3.5 py-2.5 text-sm leading-relaxed",
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-card text-card-foreground border border-border",
              )}
            >
              {m.content}
            </div>

            {m.role === "assistant" && m.usage && m.metrics && (
              <div className="flex flex-wrap items-center gap-1.5">
                <MetricBadge
                  label="in"
                  value={`${m.usage.prompt_tokens}`}
                />
                <MetricBadge
                  label="out"
                  value={`${m.usage.completion_tokens}`}
                />
                <MetricBadge
                  label="time"
                  value={`${m.metrics.responseTimeMs}ms`}
                />
                <MetricBadge
                  label="gen"
                  value={
                    m.metrics.generationTimeMs > 0
                      ? `${m.metrics.generationTimeMs}ms`
                      : "—"
                  }
                />
                <MetricBadge
                  label="tok/s"
                  value={`${m.metrics.tokensPerSecond}`}
                />
                <MetricBadge label="cost" value={formatUsd(m.metrics.costUsd)} />
              </div>
            )}
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex flex-row gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
            <Bot className="size-4" />
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card px-3.5 py-3">
            <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
            <span className="size-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
            <span className="size-2 animate-bounce rounded-full bg-muted-foreground" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
