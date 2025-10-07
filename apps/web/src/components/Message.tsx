import { useState } from 'react'
import { Clipboard, ClipboardCheck, RotateCcw, Edit } from 'lucide-react'
import type { Message } from '@core'
import { renderMarkdown } from '../lib/markdown'
import { cn } from '../lib/utils'

interface MessageProps {
  message: Message
  onRetry?: (content: string) => void
  onEdit?: (content: string) => void
  isStreaming?: boolean
}

export const MessageBubble = ({ message, onRetry, onEdit, isStreaming }: MessageProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch (error) {
      console.error('Failed to copy', error)
    }
  }

  const isAssistant = message.role === 'assistant'

  return (
    <article
      className={cn(
        'group relative w-full max-w-3xl rounded-2xl border px-5 py-4 shadow transition',
        isAssistant
          ? 'border-accent/30 bg-overlay/80 text-white before:absolute before:inset-0 before:-z-10 before:rounded-2xl before:bg-[radial-gradient(circle_at_top,rgba(0,224,184,0.12),transparent_55%)]'
          : 'border-white/10 bg-black/40 text-white/80',
      )}
    >
      <header className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.3em] text-white/40">
        <span>{isAssistant ? 'Black Chamber' : 'Operative'}</span>
        {isAssistant && isStreaming ? <span className="text-accent">Transmitting…</span> : null}
      </header>
      <div
        className="prose prose-invert max-w-none text-sm leading-relaxed [--tw-prose-body:theme(colors.white/80)]"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content || '…') }}
      />
      <footer className="mt-4 flex items-center gap-2 opacity-0 transition group-hover:opacity-100">
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] uppercase tracking-[0.3em] text-white/50 transition hover:border-accent/40 hover:text-accent"
        >
          {copied ? <ClipboardCheck className="h-3.5 w-3.5" /> : <Clipboard className="h-3.5 w-3.5" />}
          Copy
        </button>
        {isAssistant ? (
          <button
            onClick={() => onRetry?.(message.content)}
            className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] uppercase tracking-[0.3em] text-white/50 transition hover:border-accent/40 hover:text-accent"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Retry
          </button>
        ) : (
          <button
            onClick={() => onEdit?.(message.content)}
            className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] uppercase tracking-[0.3em] text-white/50 transition hover:border-accent/40 hover:text-accent"
          >
            <Edit className="h-3.5 w-3.5" /> Edit & Resend
          </button>
        )}
      </footer>
    </article>
  )
}

export default MessageBubble
