export type Role = 'system' | 'user' | 'assistant'

export interface Message {
  role: Role
  content: string
}

export interface Params {
  model: string
  temperature?: number
  top_p?: number
  top_k?: number
  repeat_penalty?: number
  max_tokens?: number
}

export type TokenStream = AsyncGenerator<string, void, void>

export interface Adapter {
  sendChat(messages: Message[], params: Params, signal?: AbortSignal): TokenStream
  listModels?(): Promise<string[]>
}

export interface RuntimeConfig {
  baseUrl: string
  headers?: Record<string, string>
}
