import { get, set, del } from 'idb-keyval'
import { nanoid } from 'nanoid/non-secure'
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Message } from '@core'
import { estimateTokens } from '../lib/stream'

export interface ChatSession {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: Message[]
  stats?: {
    tokens: number
    durationMs: number
    model: string
  }
}

export interface SessionState {
  sessions: ChatSession[]
  activeSessionId: string
  isStreaming: boolean
  streamStartedAt?: number
  streamedTokens: number
  abortStreaming?: () => void
  setActiveSession: (id: string) => void
  createSession: (initial?: Partial<ChatSession>) => string
  removeSession: (id: string) => void
  renameSession: (id: string, title: string) => void
  appendMessage: (id: string, message: Message) => void
  updateLastAssistantMessage: (id: string, updater: (message: Message) => Message) => void
  setStreaming: (abort: () => void) => void
  incrementTokens: (delta: string) => void
  finishStreaming: (sessionId: string, model: string) => void
  cancelStreaming: () => void
  importSessions: (payload: ChatSession[]) => void
  exportSessions: () => ChatSession[]
  clearSession: (id: string) => void
}

const STORAGE_KEY = 'black-chamber-sessions'

const createDefaultSession = (): ChatSession => ({
  id: nanoid(10),
  title: 'New Session',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  messages: [],
})

const initialSession = createDefaultSession()

const idbJsonStorage = createJSONStorage<SessionState>(() => ({
  async getItem(name) {
    const value = await get(name)
    return value ?? null
  },
  async setItem(name, value) {
    await set(name, value)
  },
  async removeItem(name) {
    await del(name)
  },
}))

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      sessions: [initialSession],
      activeSessionId: initialSession.id,
      isStreaming: false,
      streamedTokens: 0,
      setActiveSession: (id) => set({ activeSessionId: id }),
      createSession: (initial) => {
        const session: ChatSession = {
          ...createDefaultSession(),
          ...initial,
          id: initial?.id ?? nanoid(10),
          createdAt: initial?.createdAt ?? Date.now(),
          updatedAt: Date.now(),
          messages: initial?.messages ?? [],
        }
        set((state) => ({
          sessions: [session, ...state.sessions],
          activeSessionId: session.id,
        }))
        return session.id
      },
      removeSession: (id) =>
        set((state) => {
          let sessions = state.sessions.filter((session) => session.id !== id)
          if (!sessions.length) {
            sessions = [createDefaultSession()]
          }
          const activeSessionId =
            state.activeSessionId === id ? sessions[0]?.id ?? createDefaultSession().id : state.activeSessionId
          return { sessions, activeSessionId }
        }),
      renameSession: (id, title) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === id ? { ...session, title, updatedAt: Date.now() } : session,
          ),
        })),
      appendMessage: (id, message) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === id
              ? {
                  ...session,
                  messages: [...session.messages, message],
                  updatedAt: Date.now(),
                }
              : session,
          ),
        })),
      updateLastAssistantMessage: (id, updater) =>
        set((state) => ({
          sessions: state.sessions.map((session) => {
            if (session.id !== id) return session
            if (!session.messages.length) return session
            const messages = [...session.messages]
            const index = messages.length - 1
            messages[index] = updater(messages[index])
            return { ...session, messages, updatedAt: Date.now() }
          }),
        })),
      setStreaming: (abort) =>
        set({
          isStreaming: true,
          streamStartedAt: performance.now(),
          streamedTokens: 0,
          abortStreaming: abort,
        }),
      incrementTokens: (delta) =>
        set((state) => ({ streamedTokens: state.streamedTokens + estimateTokens(delta) })),
      finishStreaming: (sessionId, model) =>
        set((state) => ({
          isStreaming: false,
          abortStreaming: undefined,
          streamStartedAt: undefined,
          streamedTokens: 0,
          sessions: state.sessions.map((session) => {
            if (session.id !== sessionId) return session
            const durationMs = state.streamStartedAt ? performance.now() - state.streamStartedAt : 0
            return {
              ...session,
              stats: {
                tokens: state.streamedTokens,
                durationMs,
                model,
              },
            }
          }),
        })),
      cancelStreaming: () => {
        const abort = get().abortStreaming
        abort?.()
        set({
          isStreaming: false,
          abortStreaming: undefined,
          streamStartedAt: undefined,
          streamedTokens: 0,
        })
      },
      importSessions: (payload) => {
        if (!Array.isArray(payload)) return
        set({
          sessions: payload.map((session) => ({
            ...createDefaultSession(),
            ...session,
            id: session.id ?? nanoid(10),
            createdAt: session.createdAt ?? Date.now(),
            updatedAt: Date.now(),
          })),
          activeSessionId: payload[0]?.id ?? createDefaultSession().id,
        })
      },
      exportSessions: () => get().sessions,
      clearSession: (id) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id === id ? { ...session, messages: [], updatedAt: Date.now() } : session,
          ),
        })),
    }),
    {
      name: STORAGE_KEY,
      storage: idbJsonStorage,
      onRehydrateStorage: () => (state) => {
        if (!state?.sessions?.length) {
          const fresh = createDefaultSession()
          state?.createSession?.(fresh)
        }
      },
      partialize: (state) => ({ sessions: state.sessions, activeSessionId: state.activeSessionId }),
    },
  ),
)
