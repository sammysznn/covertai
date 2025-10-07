import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { createLlamaCppAdapter, createOllamaAdapter } from '@core'
import type { BackendKind } from '../lib/stream'

type SystemProfileId = 'general' | 'creative' | 'analyst' | 'developer' | 'custom'

export interface SystemProfile {
  id: SystemProfileId
  label: string
  summary: string
  prompt: string
}

export const SYSTEM_PROFILES: SystemProfile[] = [
  {
    id: 'general',
    label: 'General',
    summary: 'Balanced default directive well-suited for mixed tasks.',
    prompt:
      'You are Black Chamber, a discreet assistant for covert research and analysis. Provide concise, factual responses and always confirm next actions.',
  },
  {
    id: 'creative',
    label: 'Creative',
    summary: 'Narrative, evocative language with cinematic flair.',
    prompt:
      'Operate as a covert narrative strategist. Deliver imaginative, high-energy responses with sensory detail while staying concise.',
  },
  {
    id: 'analyst',
    label: 'Analyst',
    summary: 'Focus on summarization, risk assessment, and next steps.',
    prompt:
      'You are an intelligence analyst. Surface key findings, risks, and recommended next actions. Avoid speculation beyond the provided intel.',
  },
  {
    id: 'developer',
    label: 'Developer',
    summary: 'Hands-on technical assistant for code and tooling.',
    prompt:
      'Act as a senior developer embedded on a covert team. Provide precise code suggestions, highlight pitfalls, and document follow-up checks.',
  },
  {
    id: 'custom',
    label: 'Custom',
    summary: 'Define a bespoke directive for this session.',
    prompt: '',
  },
]

type SamplingKey = 'temperature' | 'top_p' | 'top_k' | 'repeat_penalty' | 'max_tokens'

export interface SettingsState {
  backendKind: BackendKind
  backendBaseUrls: Record<BackendKind, string>
  proxyUrl: string
  useProxy: boolean
  authToken: string
  activeModel: string
  models: string[]
  isFetchingModels: boolean
  lastModelSync?: number
  modelError?: string
  sampling: Record<SamplingKey, number | undefined>
  systemProfileId: SystemProfileId
  customSystemPrompt: string
  setBackendKind: (kind: BackendKind) => void
  setBackendUrl: (kind: BackendKind, url: string) => void
  setProxyUrl: (url: string) => void
  setUseProxy: (value: boolean) => void
  setAuthToken: (token: string) => void
  setActiveModel: (model: string) => void
  setSampling: (key: SamplingKey, value: number | undefined) => void
  setSystemProfile: (id: SystemProfileId) => void
  setCustomPrompt: (value: string) => void
  refreshModels: () => Promise<void>
}

const STORAGE_KEY = 'black-chamber-settings'

const defaultState: Omit<
  SettingsState,
  |
    'setBackendKind'
    | 'setBackendUrl'
    | 'setProxyUrl'
    | 'setUseProxy'
    | 'setAuthToken'
    | 'setActiveModel'
    | 'setSampling'
    | 'setSystemProfile'
    | 'setCustomPrompt'
    | 'refreshModels'
> = {
  backendKind: 'ollama',
  backendBaseUrls: {
    ollama: 'http://localhost:11434',
    llamacpp: 'http://localhost:8080',
  },
  proxyUrl: 'http://localhost:8788',
  useProxy: false,
  authToken: '',
  activeModel: 'llama3.1:8b',
  models: [],
  isFetchingModels: false,
  sampling: {
    temperature: 0.7,
    top_p: 0.9,
    top_k: 40,
    repeat_penalty: 1.1,
    max_tokens: 1024,
  },
  systemProfileId: 'general',
  customSystemPrompt: '',
  setBackendKind: () => undefined,
  setBackendUrl: () => undefined,
  setProxyUrl: () => undefined,
  setUseProxy: () => undefined,
  setAuthToken: () => undefined,
  setActiveModel: () => undefined,
  setSampling: () => undefined,
  setSystemProfile: () => undefined,
  setCustomPrompt: () => undefined,
  refreshModels: async () => undefined,
}

const adapterFor = (kind: BackendKind, baseUrl: string, authToken?: string) => {
  const headers = authToken ? { Authorization: `Bearer ${authToken}` } : undefined
  return kind === 'llamacpp'
    ? createLlamaCppAdapter({ baseUrl, headers })
    : createOllamaAdapter({ baseUrl, headers })
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...defaultState,
      setBackendKind: (kind) => set({ backendKind: kind }),
      setBackendUrl: (kind, url) =>
        set((state) => ({ backendBaseUrls: { ...state.backendBaseUrls, [kind]: url } })),
      setProxyUrl: (url) => set({ proxyUrl: url }),
      setUseProxy: (value) => set({ useProxy: value }),
      setAuthToken: (token) => set({ authToken: token }),
      setActiveModel: (model) => set({ activeModel: model }),
      setSampling: (key, value) =>
        set((state) => ({ sampling: { ...state.sampling, [key]: value } })),
      setSystemProfile: (id) => set({ systemProfileId: id }),
      setCustomPrompt: (value) => set({ customSystemPrompt: value }),
      refreshModels: async () => {
        const state = get()
        const baseUrl = state.useProxy ? state.proxyUrl : state.backendBaseUrls[state.backendKind]
        set({ isFetchingModels: true, modelError: undefined })
        try {
          const adapter = adapterFor(state.backendKind, baseUrl, state.authToken)
          const models = await adapter.listModels?.()
          if (models && models.length) {
            set({
              models,
              activeModel: models.includes(state.activeModel) ? state.activeModel : models[0],
              isFetchingModels: false,
              lastModelSync: Date.now(),
            })
          } else {
            set({ models: [], isFetchingModels: false, lastModelSync: Date.now() })
          }
        } catch (error) {
          set({
            isFetchingModels: false,
            modelError: error instanceof Error ? error.message : String(error),
          })
        }
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        backendKind: state.backendKind,
        backendBaseUrls: state.backendBaseUrls,
        proxyUrl: state.proxyUrl,
        useProxy: state.useProxy,
        authToken: state.authToken,
        activeModel: state.activeModel,
        sampling: state.sampling,
        systemProfileId: state.systemProfileId,
        customSystemPrompt: state.customSystemPrompt,
      }),
    },
  ),
)

export const getActiveBaseUrl = (state: SettingsState) =>
  state.useProxy ? `${state.proxyUrl.replace(/\/$/, '')}/api` : state.backendBaseUrls[state.backendKind]

export const activeSystemPrompt = (state: SettingsState) => {
  if (state.systemProfileId === 'custom') {
    return state.customSystemPrompt.trim() || undefined
  }
  const selection = SYSTEM_PROFILES.find((profile) => profile.id === state.systemProfileId)
  return selection?.prompt
}
