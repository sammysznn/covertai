import { useEffect } from 'react'
import { useSettingsStore, SYSTEM_PROFILES, activeSystemPrompt, getActiveBaseUrl } from '../stores/settings'
import { useSessionStore } from '../stores/session'
import type { BackendKind } from '../lib/stream'
import { cn } from '../lib/utils'
import { RefreshCcw, ShieldCheck } from 'lucide-react'

const backendLabels: Record<BackendKind, string> = {
  ollama: 'Ollama (Local)',
  llamacpp: 'llama.cpp Server',
}

export const ModelSwitcher = () => {
  const {
    backendKind,
    backendBaseUrls,
    proxyUrl,
    useProxy,
    authToken,
    activeModel,
    models,
    sampling,
    systemProfileId,
    customSystemPrompt,
    isFetchingModels,
    modelError,
  } = useSettingsStore()
  const setBackendKind = useSettingsStore((state) => state.setBackendKind)
  const setBackendUrl = useSettingsStore((state) => state.setBackendUrl)
  const setProxyUrl = useSettingsStore((state) => state.setProxyUrl)
  const setUseProxy = useSettingsStore((state) => state.setUseProxy)
  const setAuthToken = useSettingsStore((state) => state.setAuthToken)
  const setActiveModel = useSettingsStore((state) => state.setActiveModel)
  const setSampling = useSettingsStore((state) => state.setSampling)
  const setSystemProfile = useSettingsStore((state) => state.setSystemProfile)
  const setCustomPrompt = useSettingsStore((state) => state.setCustomPrompt)
  const refreshModels = useSettingsStore((state) => state.refreshModels)

  const isStreaming = useSessionStore((state) => state.isStreaming)

  useEffect(() => {
    if (!models.length) {
      refreshModels().catch((error) => console.error('Model refresh failed', error))
    }
  }, [])

  const activePrompt = useSettingsStore(activeSystemPrompt)
  const baseUrl = useSettingsStore(getActiveBaseUrl)

  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4 text-sm shadow-[0_0_16px_rgba(0,0,0,0.35)]">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-white">Model & Runtime</h3>
          <p className="text-[11px] uppercase tracking-[0.3em] text-white/30">Configure backend, model, and sampling</p>
        </div>
        <button
          onClick={() => refreshModels()}
          disabled={isFetchingModels}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-md border transition',
            isFetchingModels
              ? 'border-white/10 text-white/30'
              : 'border-accent/40 text-accent hover:border-accent/60 hover:bg-accent/10',
          )}
        >
          <RefreshCcw className={cn('h-4 w-4', isFetchingModels && 'animate-spin')} />
        </button>
      </header>

      <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.25em] text-white/40">
        Runtime
        <select
          value={backendKind}
          onChange={(event) => setBackendKind(event.target.value as BackendKind)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
          disabled={isStreaming}
        >
          {Object.entries(backendLabels).map(([value, label]) => (
            <option key={value} value={value} className="bg-overlay text-black">
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.25em] text-white/40">
        Backend Base URL
        <input
          value={backendBaseUrls[backendKind]}
          onChange={(event) => setBackendUrl(backendKind, event.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
        />
      </label>

      <div className="mb-3 space-y-2 rounded-lg border border-white/10 bg-black/20 p-3">
        <label className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-white/40">
          <span>Use Proxy</span>
          <input
            type="checkbox"
            checked={useProxy}
            onChange={(event) => setUseProxy(event.target.checked)}
            className="h-4 w-4 rounded border border-white/30 bg-transparent"
          />
        </label>
        <input
          value={proxyUrl}
          onChange={(event) => setProxyUrl(event.target.value)}
          placeholder="http://localhost:8788"
          className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
        />
        <input
          value={authToken}
          onChange={(event) => setAuthToken(event.target.value)}
          placeholder="Bearer token (optional)"
          className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
        />
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/25">
          Active Endpoint: {baseUrl}
        </p>
      </div>

      <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.25em] text-white/40">
        Model
        <select
          value={activeModel}
          onChange={(event) => setActiveModel(event.target.value)}
          className="mt-1 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
        >
          {models.length ? (
            models.map((model) => (
              <option key={model} value={model} className="bg-overlay text-black">
                {model}
              </option>
            ))
          ) : (
            <option value={activeModel}>Manual: {activeModel}</option>
          )}
        </select>
      </label>

      {modelError ? (
        <p className="mb-3 rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
          {modelError}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-3 text-xs">
        {(
          [
            ['temperature', [0, 2]],
            ['top_p', [0, 1]],
            ['top_k', [0, 200]],
            ['repeat_penalty', [0.8, 2]],
            ['max_tokens', [64, 4096]],
          ] as const
        ).map(([key, [min, max]]) => (
          <label key={key} className="space-y-1 uppercase tracking-[0.25em] text-white/40">
            <span>{key.replace('_', ' ')}</span>
            <input
              type="number"
              value={sampling[key] ?? ''}
              min={min}
              max={max}
              step={key === 'max_tokens' ? 64 : 0.05}
              onChange={(event) => setSampling(key, Number(event.target.value))}
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
            />
          </label>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-[0.25em] text-white/40">System Profile</h4>
          <div className="flex items-center gap-1 text-[11px] text-white/30">
            <ShieldCheck className="h-3.5 w-3.5" />
            Secured
          </div>
        </div>
        <div className="grid gap-2">
          {SYSTEM_PROFILES.map((profile) => (
            <button
              key={profile.id}
              className={cn(
                'rounded-lg border px-3 py-2 text-left transition',
                systemProfileId === profile.id
                  ? 'border-accent/60 bg-accent/10'
                  : 'border-white/10 bg-black/40 hover:border-accent/30 hover:bg-white/5',
              )}
              onClick={() => setSystemProfile(profile.id)}
            >
              <div className="text-sm font-medium text-white">{profile.label}</div>
              <div className="text-[11px] text-white/40">{profile.summary}</div>
            </button>
          ))}
        </div>
        {systemProfileId === 'custom' ? (
          <textarea
            value={customSystemPrompt}
            onChange={(event) => setCustomPrompt(event.target.value)}
            placeholder="Define mission directives…"
            className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-white focus:border-accent/60 focus:outline-none"
            rows={3}
          />
        ) : null}
      </div>

      <footer className="mt-4 text-[10px] uppercase tracking-[0.3em] text-white/25">
        Active directive preview: {activePrompt ? `${activePrompt.slice(0, 70)}…` : 'None'}
      </footer>
    </div>
  )
}

export default ModelSwitcher
