import { useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import type { Message } from '@core'
import { useSessionStore } from '../stores/session'
import { useSettingsStore, activeSystemPrompt } from '../stores/settings'
import { Composer } from './Composer'
import { MessageBubble } from './Message'
import { streamChat } from '../lib/stream'
import { composerValueAtom, focusComposerAtom } from '../stores/ui'
import { useSetAtom } from 'jotai'

export const ChatPane = () => {
  const activeSessionId = useSessionStore((state) => state.activeSessionId)
  const sessions = useSessionStore((state) => state.sessions)
  const session = useMemo(
    () => sessions.find((item) => item.id === activeSessionId),
    [sessions, activeSessionId],
  )

  const appendMessage = useSessionStore((state) => state.appendMessage)
  const updateLastAssistantMessage = useSessionStore((state) => state.updateLastAssistantMessage)
  const setStreaming = useSessionStore((state) => state.setStreaming)
  const finishStreaming = useSessionStore((state) => state.finishStreaming)
  const incrementTokens = useSessionStore((state) => state.incrementTokens)
  const cancelStreaming = useSessionStore((state) => state.cancelStreaming)
  const isStreaming = useSessionStore((state) => state.isStreaming)

  const {
    backendKind,
    backendBaseUrls,
    proxyUrl,
    useProxy,
    authToken,
    activeModel,
    sampling,
  } = useSettingsStore()
  const activePrompt = useSettingsStore(activeSystemPrompt)

  const setFocusComposer = useSetAtom(focusComposerAtom)
  const setComposerValue = useSetAtom(composerValueAtom)
  const scrollerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: 'smooth' })
  }, [session?.messages?.length])

  const baseUrl = useProxy ? `${proxyUrl.replace(/\/$/, '')}/api` : backendBaseUrls[backendKind]
  const headers = authToken ? { Authorization: `Bearer ${authToken}` } : undefined

  const handleSend = async (content: string) => {
    if (!session) return
    if (!activeModel) {
      toast.error('No model selected. Refresh the model list inside settings.')
      return
    }

    cancelStreaming()

    const history = session.messages
    const userMessage: Message = { role: 'user', content }
    const payload: Message[] = [
      ...(activePrompt
        ? [
            {
              role: 'system' as const,
              content: activePrompt,
            },
          ]
        : []),
      ...history,
      userMessage,
    ]

    appendMessage(session.id, userMessage)
    appendMessage(session.id, { role: 'assistant', content: '' })

    const { cancel } = streamChat({
      kind: backendKind,
      baseUrl,
      headers,
      messages: payload,
      params: {
        model: activeModel,
        temperature: sampling.temperature,
        top_p: sampling.top_p,
        top_k: sampling.top_k,
        repeat_penalty: sampling.repeat_penalty,
        max_tokens: sampling.max_tokens,
      },
      onToken: (delta) => {
        updateLastAssistantMessage(session.id, (message) => ({ ...message, content: (message.content ?? '') + delta }))
        incrementTokens(delta)
      },
      onDone: () => {
        finishStreaming(session.id, activeModel)
      },
      onError: (error) => {
        toast.error(error.message || 'Transmission failed')
        finishStreaming(session.id, activeModel)
      },
    })

    setStreaming(cancel)
  }

  return (
    <div className="flex flex-1 min-h-0 flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto px-6 py-6 scrollbar-thin" ref={scrollerRef}>
        <AnimatePresence initial={false}>
          {session?.messages.length ? (
            session.messages.map((message, index) => {
              const previousUser = [...session.messages]
                .slice(0, index + 1)
                .filter((msg) => msg.role === 'user')
                .at(-1)

              return (
                <motion.div
                  key={`${message.role}-${index}`}
                  initial={{ opacity: 0, translateY: 12 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
                className="mb-4"
                >
                  <MessageBubble
                    message={message}
                    isStreaming={isStreaming && index === session.messages.length - 1}
                    onRetry={() => previousUser && handleSend(previousUser.content)}
                    onEdit={(content) => {
                      cancelStreaming()
                      setComposerValue(content)
                      setFocusComposer((value) => value + 1)
                    }}
                  />
                </motion.div>
              )
            })
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-white/40">
              <div className="space-y-2 text-center">
                <div className="text-accent text-[11px] uppercase tracking-[0.3em]">Awaiting directive…</div>
                <p className="text-lg font-medium text-white">
                  Deploy a prompt to commence the operation.
                </p>
              </div>
            </div>
          )}
        </AnimatePresence>
      </div>
      <div className="border-t border-white/10 bg-black/30 px-6 py-4">
        <Composer onSend={handleSend} onStop={cancelStreaming} isStreaming={isStreaming} />
      </div>
    </div>
  )
}

export default ChatPane
