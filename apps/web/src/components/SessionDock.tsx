import { useState } from 'react'
import { Trash2, Plus } from 'lucide-react'
import { useSessionStore } from '../stores/session'
import { cn, formatDate } from '../lib/utils'

interface SessionDockProps {
  onCreate: () => void
  onImport: () => void
}

export const SessionDock = ({ onCreate, onImport }: SessionDockProps) => {
  const sessions = useSessionStore((state) => state.sessions)
  const activeSessionId = useSessionStore((state) => state.activeSessionId)
  const setActiveSession = useSessionStore((state) => state.setActiveSession)
  const removeSession = useSessionStore((state) => state.removeSession)
  const isStreaming = useSessionStore((state) => state.isStreaming)
  const [confirmFor, setConfirmFor] = useState<string | null>(null)

  return (
    <aside className="flex w-64 min-h-0 flex-col border-r border-white/5 bg-black/20 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[11px] uppercase tracking-[0.3em] text-white/50">Sessions</span>
        <div className="flex items-center gap-2">
          <button
            onClick={onCreate}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-accent/30 bg-accent/10 text-accent transition hover:border-accent/60 hover:bg-accent/20"
            title="New session"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            onClick={onImport}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/10 text-white/70 transition hover:border-accent/40 hover:text-accent"
            title="Import sessions"
          >
            ⇪
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-6 scrollbar-thin">
        <ul className="space-y-2">
          {sessions.map((session) => {
            const isActive = session.id === activeSessionId
            const showConfirm = confirmFor === session.id
            return (
              <li key={session.id}>
                <button
                  onClick={() => setActiveSession(session.id)}
                  className={cn(
                    'group relative w-full rounded-lg border px-3 py-2 text-left transition',
                    isActive
                      ? 'border-accent/80 bg-accent/10 shadow-[0_0_20px_rgba(0,224,184,0.25)]'
                      : 'border-white/5 bg-white/5 hover:border-accent/30 hover:bg-white/10',
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-medium text-white/80">
                    <span className="truncate text-sm font-semibold tracking-tight text-white">
                      {session.title || 'Untitled Session'}
                    </span>
                    {isActive && isStreaming ? (
                      <span className="flex items-center gap-1 text-[10px] uppercase tracking-[0.3em] text-accent">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent/60 opacity-75"></span>
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-accent shadow-[0_0_10px_rgba(0,224,184,0.7)]"></span>
                        </span>
                        Live
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 text-[11px] uppercase tracking-[0.3em] text-white/30">
                    {formatDate(session.updatedAt)}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-white/40">
                    <span>{session.messages.length} exchanges</span>
                    <button
                      className="rounded border border-transparent p-1 text-white/20 transition hover:border-warning/40 hover:text-warning"
                      onClick={(event) => {
                        event.stopPropagation()
                        if (!showConfirm) {
                          setConfirmFor(session.id)
                        } else {
                          removeSession(session.id)
                          setConfirmFor(null)
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {showConfirm ? (
                    <div className="mt-2 text-[11px] text-warning">
                      Tap again to confirm purge.
                    </div>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </aside>
  )
}

export default SessionDock
