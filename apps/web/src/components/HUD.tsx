import { useEffect, useRef, useState } from 'react'
import { useSessionStore } from '../stores/session'
import { Settings, Plus, Upload, Download, Bot } from 'lucide-react'
import { cn } from '../lib/utils'

interface HUDProps {
  onOpenSettings: () => void
  onNewSession: () => void
  onExport: () => void
  onImportRequest: () => void
  onOpenPalette: () => void
}

const formatDuration = (durationMs?: number) => {
  if (!durationMs) return '0.0s'
  return `${(durationMs / 1000).toFixed(1)}s`
}

export const HUD = ({ onOpenSettings, onNewSession, onExport, onImportRequest, onOpenPalette }: HUDProps) => {
  const activeSessionId = useSessionStore((state) => state.activeSessionId)
  const session = useSessionStore((state) =>
    state.sessions.find((item) => item.id === state.activeSessionId),
  )
  const renameSession = useSessionStore((state) => state.renameSession)
  const isStreaming = useSessionStore((state) => state.isStreaming)

  const [isEditing, setIsEditing] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [isEditing, activeSessionId])

  const stats = session?.stats

  return (
    <header className="sticky top-0 z-50 backdrop-blur bg-background/70 border-b border-white/5">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-md border border-accent/30 bg-accent/5 text-accent shadow-[0_0_12px_rgba(0,224,184,0.2)]">
            <Bot className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            {isEditing ? (
              <input
                ref={inputRef}
                defaultValue={session?.title ?? 'Untitled Session'}
                onBlur={(event) => {
                  renameSession(activeSessionId, event.target.value.trim() || 'Untitled Session')
                  setIsEditing(false)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.currentTarget.blur()
                  }
                  if (event.key === 'Escape') {
                    event.currentTarget.value = session?.title ?? 'Untitled Session'
                    event.currentTarget.blur()
                  }
                }}
                className="bg-transparent text-lg font-semibold focus:outline-none"
              />
            ) : (
              <button
                className="text-left text-lg font-semibold text-white/90 hover:text-white transition-colors"
                onDoubleClick={() => setIsEditing(true)}
                onClick={() => setIsEditing(true)}
              >
                {session?.title ?? 'Untitled Session'}
              </button>
            )}
            <span className="text-xs uppercase tracking-[0.3em] text-white/40">
              Black Chamber // {isStreaming ? 'Live Stream' : 'Standby'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium">
          <div className="flex items-center gap-2 rounded-md border border-white/5 bg-white/5 px-3 py-1.5 text-white/70">
            <span className="text-[10px] uppercase tracking-[0.3em] text-white/30">Tokens/s</span>
            <span>{stats ? Math.max(1, Math.round((stats.tokens / Math.max(stats.durationMs, 1)) * 1000)) : 0}</span>
          </div>
          <div className="flex items-center gap-2 rounded-md border border-white/5 bg-white/5 px-3 py-1.5 text-white/70">
            <span className="text-[10px] uppercase tracking-[0.3em] text-white/30">Elapsed</span>
            <span>{formatDuration(stats?.durationMs)}</span>
          </div>
          <nav className="flex items-center gap-2 text-white/70">
            <button
              title="Command Palette (⌘K)"
              onClick={onOpenPalette}
              className="rounded-md border border-white/5 bg-white/10 px-2 py-1 text-xs uppercase tracking-[0.2em] transition hover:border-accent/50 hover:text-white"
            >
              CMD
            </button>
            <button
              onClick={onNewSession}
              className="rounded-md border border-white/10 bg-white/5 px-2 py-1 transition hover:border-accent/60 hover:text-accent"
              title="New session (⌘N)"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              onClick={onExport}
              className="rounded-md border border-white/10 bg-white/5 px-2 py-1 transition hover:border-accent/60 hover:text-accent"
              title="Export sessions (⌘S)"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              onClick={onImportRequest}
              className="rounded-md border border-white/10 bg-white/5 px-2 py-1 transition hover:border-warning/50 hover:text-warning"
              title="Import sessions"
            >
              <Upload className="h-4 w-4" />
            </button>
            <button
              onClick={onOpenSettings}
              className={cn(
                'rounded-md border border-white/10 bg-white/5 px-2 py-1 transition',
                'hover:border-accent/60 hover:text-accent',
              )}
              title="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </nav>
        </div>
      </div>
    </header>
  )
}

export default HUD
