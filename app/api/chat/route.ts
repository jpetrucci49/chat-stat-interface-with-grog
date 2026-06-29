import { type NextRequest, NextResponse } from "next/server"
import { computeCost } from "@/lib/chat-types"

// Llama 3 model served on Groq's free tier
const MODEL = "llama-3.1-8b-instant"
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

type ChatMessage = {
  role: "system" | "user" | "assistant"
  content: string
}

export async function POST(req: NextRequest) {
  const rawKey = process.env.GROQ_API_KEY
  if (!rawKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured." },
      { status: 500 },
    )
  }
  // Strip accidental whitespace/quotes that often sneak in when pasting keys.
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, "")

  // Groq keys start with "gsk_". An "xai-" key is for xAI/Grok, not Groq,
  // and will be rejected with a 401, so flag it with a clear message.
  if (!apiKey.startsWith("gsk_")) {
    return NextResponse.json(
      {
        error:
          "The configured GROQ_API_KEY doesn't look like a Groq key (Groq keys start with \"gsk_\"). It appears to be a key for a different provider. Create a free key at https://console.groq.com/keys and set it as GROQ_API_KEY.",
      },
      { status: 401 },
    )
  }

  let messages: ChatMessage[]
  try {
    const body = await req.json()
    messages = body.messages
    if (!Array.isArray(messages)) {
      throw new Error("messages must be an array")
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 })
  }

  const start = performance.now()

  let groqRes: Response
  try {
    groqRes = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        // Bearer Token authentication
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are a helpful, concise assistant powered by Meta's Llama 3 running on Groq.",
          },
          ...messages,
        ],
      }),
    })
  } catch {
    return NextResponse.json(
      { error: "Failed to reach Groq API." },
      { status: 502 },
    )
  }

  if (!groqRes.ok) {
    const detail = await groqRes.text()
    return NextResponse.json(
      { error: `Groq API error (${groqRes.status}): ${detail}` },
      { status: groqRes.status },
    )
  }

  const data = await groqRes.json()
  const responseTimeMs = Math.round(performance.now() - start)

  const content: string = data.choices?.[0]?.message?.content ?? ""
  const rawUsage = data.usage ?? {}
  const usage = {
    prompt_tokens: rawUsage.prompt_tokens ?? 0,
    completion_tokens: rawUsage.completion_tokens ?? 0,
    total_tokens: rawUsage.total_tokens ?? 0,
    // Groq reports per-phase timing in seconds.
    prompt_time: rawUsage.prompt_time,
    completion_time: rawUsage.completion_time,
    total_time: rawUsage.total_time,
    queue_time: rawUsage.queue_time ?? data.x_groq?.usage?.queue_time,
  }

  // Prefer Groq's reported generation time for accurate throughput; fall back
  // to wall-clock time if it's missing.
  const genSeconds = usage.completion_time ?? responseTimeMs / 1000
  const tokensPerSecond =
    genSeconds > 0
      ? Math.round((usage.completion_tokens / genSeconds) * 10) / 10
      : 0

  const { totalCostUsd } = computeCost(
    usage.prompt_tokens,
    usage.completion_tokens,
  )

  const queueTimeMs = usage.queue_time
    ? Math.round(usage.queue_time * 1000)
    : 0
  const promptTimeMs = usage.prompt_time
    ? Math.round(usage.prompt_time * 1000)
    : 0
  const generationTimeMs = usage.completion_time
    ? Math.round(usage.completion_time * 1000)
    : 0

  return NextResponse.json({
    content,
    usage,
    metrics: {
      model: data.model ?? MODEL,
      responseTimeMs,
      tokensPerSecond,
      queueTimeMs,
      promptTimeMs,
      generationTimeMs,
      costUsd: totalCostUsd,
    },
  })
}
