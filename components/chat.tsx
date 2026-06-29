"use client"

import { useEffect, useMemo, useState } from "react"
import { RotateCcw, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MessageList } from "@/components/message-list"
import { MessageInput } from "@/components/message-input"
import { StatsSidebar } from "@/components/stats-sidebar"
import { type Message, STORAGE_KEY } from "@/lib/chat-types"
import { computeSessionStats } from "@/lib/session-stats"

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Message[]
        if (Array.isArray(parsed)) setMessages(parsed)
      }
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
    } catch {
      // storage may be full or unavailable
    }
  }, [messages, hydrated])

  // Tick every 30s so session duration stays current while the tab is open.
  useEffect(() => {
    if (messages.length === 0) return
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [messages.length])

  const sessionStats = useMemo(
    () => computeSessionStats(messages, now),
    [messages, now],
  )

  async function handleSend(text: string) {
    setError(null)
    const timestamp = Date.now()
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      createdAt: timestamp,
    }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setIsLoading(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error ?? "Request failed")
      }

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.content,
        createdAt: Date.now(),
        usage: data.usage,
        metrics: data.metrics,
      }
      setMessages((prev) => [...prev, assistantMessage])
      setNow(Date.now())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.")
    } finally {
      setIsLoading(false)
    }
  }

  function handleReset() {
    setMessages([])
    setError(null)
    setNow(Date.now())
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border px-4 py-3 md:px-6">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="size-4" />
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-none">
                Llama 3 · Groq
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">
                Chat with token tracking
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={messages.length === 0 || isLoading}
          >
            <RotateCcw className="size-4" />
            New chat
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <MessageList messages={messages} isLoading={isLoading} />
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 mb-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </div>
        )}

        <MessageInput onSend={handleSend} disabled={isLoading} />
      </div>

      <StatsSidebar stats={sessionStats} />
    </div>
  )
}
