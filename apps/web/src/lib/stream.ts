import {
  Adapter,
  Message,
  Params,
  createLlamaCppAdapter,
  createOllamaAdapter,
} from '@core'

export type BackendKind = 'ollama' | 'llamacpp'

export interface StreamOptions {
  kind: BackendKind
  baseUrl: string
  headers?: Record<string, string>
  messages: Message[]
  params: Params
  onToken?: (delta: string) => void
  onDone?: () => void
  onError?: (error: Error) => void
}

export const estimateTokens = (text: string) => Math.max(1, Math.round(text.length / 4))

const getAdapter = (kind: BackendKind, baseUrl: string, headers?: Record<string, string>): Adapter => {
  switch (kind) {
    case 'llamacpp':
      return createLlamaCppAdapter({ baseUrl, headers })
    case 'ollama':
    default:
      return createOllamaAdapter({ baseUrl, headers })
  }
}

export const streamChat = (options: StreamOptions) => {
  const controller = new AbortController()
  const adapter = getAdapter(options.kind, options.baseUrl, options.headers)

  ;(async () => {
    try {
      for await (const chunk of adapter.sendChat(options.messages, options.params, controller.signal)) {
        options.onToken?.(chunk)
      }
      options.onDone?.()
    } catch (error) {
      if (!controller.signal.aborted) {
        options.onError?.(error as Error)
      }
    }
  })()

  return {
    cancel: () => controller.abort(),
    signal: controller.signal,
  }
}
