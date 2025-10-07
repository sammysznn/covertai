import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { LlamaCppAdapter } from './llamacpp'
import type { Message } from '../types'

const encoder = new TextEncoder()

const mockSSEStream = (payloads: string[]) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      for (const payload of payloads) {
        controller.enqueue(encoder.encode(`data: ${payload}\n\n`))
      }
      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  })

describe('LlamaCppAdapter', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('streams SSE responses', async () => {
    const payloads = [
      JSON.stringify({ choices: [{ delta: { content: 'Stealth ' } }] }),
      JSON.stringify({ choices: [{ delta: { content: 'mode' } }] }),
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(mockSSEStream(payloads), {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
      ),
    )

    const adapter = new LlamaCppAdapter({ baseUrl: 'http://localhost:8080' })
    const messages: Message[] = [{ role: 'user', content: 'Go stealth' }]

    const chunks: string[] = []
    for await (const delta of adapter.sendChat(messages, { model: 'spy' })) {
      chunks.push(delta)
    }

    expect(chunks.join('')).toBe('Stealth mode')
    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:8080/v1/chat/completions',
      expect.objectContaining({ method: 'POST' }),
    )
  })
})
