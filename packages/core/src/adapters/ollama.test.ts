import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { OllamaAdapter } from './ollama'
import type { Message } from '../types'

const encoder = new TextEncoder()

const mockStream = (lines: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const line of lines) {
        controller.enqueue(encoder.encode(`${line}\n`))
      }
      controller.close()
    },
  })

describe('OllamaAdapter', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('streams chat responses as tokens', async () => {
    const lines = [
      JSON.stringify({ message: { content: 'Hel' } }),
      JSON.stringify({ message: { content: 'lo' } }),
      JSON.stringify({ done: true }),
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(mockStream(lines), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const adapter = new OllamaAdapter({ baseUrl: 'http://localhost:11434' })
    const messages: Message[] = [{ role: 'user', content: 'Hello?' }]

    const chunks: string[] = []
    for await (const delta of adapter.sendChat(messages, { model: 'test-model' })) {
      chunks.push(delta)
    }

    expect(chunks.join('')).toBe('Hello')
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:11434/api/chat',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('lists models from tags endpoint', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({ models: [{ name: 'dolphin3' }, { name: 'llama3.1:8b' }] }),
          { status: 200 },
        ),
      ),
    )

    const adapter = new OllamaAdapter({ baseUrl: 'http://localhost:11434' })
    const models = await adapter.listModels()
    expect(models).toEqual(['dolphin3', 'llama3.1:8b'])
  })
})
