import { Adapter, Message, Params, RuntimeConfig, TokenStream } from '../types'

export interface OllamaAdapterOptions extends RuntimeConfig {}

const parseLine = (line: string) => {
  try {
    return JSON.parse(line) as {
      message?: { content?: string }
      done?: boolean
      error?: string
    }
  } catch (error) {
    console.warn('[ollama] failed to parse line', { line, error })
    return null
  }
}

export class OllamaAdapter implements Adapter {
  private readonly baseUrl: string
  private readonly headers: Record<string, string>

  constructor(options: OllamaAdapterOptions = { baseUrl: 'http://localhost:11434' }) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '') || 'http://localhost:11434'
    this.headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...options.headers,
    }
  }

  async *sendChat(messages: Message[], params: Params, signal?: AbortSignal): TokenStream {
    const controller = new AbortController()
    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), { once: true })
    }
    const url = `${this.baseUrl}/api/chat`

    const response = await fetch(url, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        model: params.model,
        messages,
        stream: true,
        options: {
          temperature: params.temperature,
          top_p: params.top_p,
          top_k: params.top_k,
          repeat_penalty: params.repeat_penalty,
          num_predict: params.max_tokens,
        },
      }),
      signal: controller.signal,
    })

    if (!response.ok || !response.body) {
      throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })

        let newlineIndex: number
        while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim()
          buffer = buffer.slice(newlineIndex + 1)
          if (!line) continue

          const payload = parseLine(line)
          if (!payload) continue
          if (payload.error) throw new Error(payload.error)
          const chunk = payload.message?.content
          if (chunk) {
            yield chunk
          }
          if (payload.done) return
        }
      }

      if (buffer.length) {
        const payload = parseLine(buffer)
        const chunk = payload?.message?.content
        if (chunk) {
          yield chunk
        }
      }
    } finally {
      controller.abort()
      reader.releaseLock()
    }
  }

  async listModels(): Promise<string[]> {
    const response = await fetch(`${this.baseUrl}/api/tags`, {
      headers: this.headers,
    })
    if (!response.ok) {
      throw new Error(`Failed to list Ollama models: ${response.status} ${response.statusText}`)
    }
    const data = (await response.json()) as {
      models?: Array<{ name?: string }>
    }
    return (data.models ?? []).map((model) => model.name).filter((name): name is string => Boolean(name))
  }
}

export const createOllamaAdapter = (options?: OllamaAdapterOptions): Adapter => new OllamaAdapter(options)
