import { Adapter, Message, Params, RuntimeConfig, TokenStream } from '../types'

export interface LlamaCppAdapterOptions extends RuntimeConfig {}

const parseSSE = (chunk: string) => {
  return chunk
    .split('\n\n')
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const line = block.replace(/^data:\s*/, '')
      if (line === '[DONE]') {
        return { done: true as const }
      }
      try {
        return JSON.parse(line) as {
          choices?: Array<{ delta?: { content?: string } }>
          error?: string
        }
      } catch (error) {
        console.warn('[llama.cpp] Failed to parse chunk', { block, error })
        return null
      }
    })
    .filter((entry): entry is { done: true } | { choices?: Array<{ delta?: { content?: string } }> } => entry !== null)
}

export class LlamaCppAdapter implements Adapter {
  private readonly baseUrl: string
  private readonly headers: Record<string, string>

  constructor(options: LlamaCppAdapterOptions = { baseUrl: 'http://localhost:8080' }) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '') || 'http://localhost:8080'
    this.headers = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...options.headers,
    }
  }

  async *sendChat(messages: Message[], params: Params, signal?: AbortSignal): TokenStream {
    const controller = new AbortController()
    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), { once: true })
    }
    const response = await fetch(`${this.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        model: params.model,
        messages,
        stream: true,
        temperature: params.temperature,
        top_p: params.top_p,
        top_k: params.top_k,
        repeat_penalty: params.repeat_penalty,
        max_tokens: params.max_tokens,
      }),
      signal: controller.signal,
    })

    if (!response.ok || !response.body) {
      throw new Error(`llama.cpp request failed: ${response.status} ${response.statusText}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value, { stream: true })
        const blocks = parseSSE(text)
        for (const block of blocks) {
          if ('done' in block) {
            return
          }
          const chunk = block.choices?.[0]?.delta?.content
          if (chunk) {
            yield chunk
          }
        }
      }
    } finally {
      controller.abort()
      reader.releaseLock()
    }
  }

  async listModels(): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/v1/models`, {
      headers: this.headers,
    })
    if (!response.ok) {
      throw new Error(`Failed to list llama.cpp models: ${response.status} ${response.statusText}`)
    }
    const data = (await response.json()) as {
      data?: Array<{ id?: string }>
    }
    return (data.data ?? []).map((entry) => entry.id).filter((id): id is string => Boolean(id))
  }
}

export const createLlamaCppAdapter = (options?: LlamaCppAdapterOptions): Adapter => new LlamaCppAdapter(options)
