import { useAtom } from 'jotai'
import { useEffect, useRef } from 'react'
import { ArrowUpRight, Square } from 'lucide-react'
import { composerValueAtom, focusComposerAtom } from '../stores/ui'
import { cn } from '../lib/utils'

interface ComposerProps {
  onSend: (content: string) => void
  onStop: () => void
  isStreaming: boolean
}

export const Composer = ({ onSend, isStreaming, onStop }: ComposerProps) => {
  const [value, setValue] = useAtom(composerValueAtom)
  const [focusSignal] = useAtom(focusComposerAtom)
  const ref = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (focusSignal > 0) {
      ref.current?.focus()
    }
  }, [focusSignal])

  const handleSend = () => {
    const trimmed = value.trim()
    if (!trimmed) return
    onSend(trimmed)
    setValue('')
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4 shadow-[0_0_20px_rgba(0,0,0,0.4)]">
      <textarea
        ref={ref}
        value={value}
        placeholder="Transmit directive…"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            handleSend()
          } else if (event.key === 'Escape' && isStreaming) {
            event.preventDefault()
            onStop()
          }
        }}
        rows={4}
        className="w-full resize-none bg-transparent text-sm text-white/90 outline-none placeholder:text-white/30"
      />
      <div className="mt-3 flex items-center justify-between text-[11px] uppercase tracking-[0.3em] text-white/40">
        <span>
          ⌘ + Enter to deploy • Shift + Enter for newline • Esc to abort
        </span>
        <button
          onClick={isStreaming ? onStop : handleSend}
          className={cn(
            'flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition',
            isStreaming
              ? 'border-warning/50 bg-warning/10 text-warning hover:bg-warning/20'
              : 'border-accent/60 bg-accent/10 text-accent hover:bg-accent/20',
          )}
        >
          {isStreaming ? (
            <>
              <Square className="h-3.5 w-3.5" /> Halt Stream
            </>
          ) : (
            <>
              <ArrowUpRight className="h-3.5 w-3.5" /> Send
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default Composer
